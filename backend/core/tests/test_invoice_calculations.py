"""
Unit tests for Invoice Calculation Service

Tests all VAT calculation scenarios:
- Czech domestic invoices (WITH_VAT, WITHOUT_VAT)
- EU B2B (REVERSE_CHARGE)
- EU B2C (OSS)
- Export (EXEMPT)
"""

import pytest
from decimal import Decimal
from backend.core.services import invoice_service
from backend.core.models.utils import VatMode


# =====================================================
# MOCK DATA
# =====================================================

class MockCompany:
    """Mock company for testing"""
    def __init__(self, name, country, is_vat_payer=True, vat_id=None):
        self.name = name
        self.address_country = country
        self.is_vat_payer = is_vat_payer
        self.vat_id = vat_id


# =====================================================
# VAT ID VALIDATION TESTS
# =====================================================

def test_validate_vat_id_cz_valid():
    """Test valid Czech VAT ID"""
    is_valid, country = invoice_service.validate_vat_id_format("CZ12345678")
    assert is_valid is True
    assert country == "CZ"


def test_validate_vat_id_de_valid():
    """Test valid German VAT ID"""
    is_valid, country = invoice_service.validate_vat_id_format("DE123456789")
    assert is_valid is True
    assert country == "DE"


def test_validate_vat_id_invalid():
    """Test invalid VAT ID"""
    is_valid, country = invoice_service.validate_vat_id_format("INVALID")
    assert is_valid is False
    assert country is None


def test_validate_vat_id_empty():
    """Test empty VAT ID"""
    is_valid, country = invoice_service.validate_vat_id_format("")
    assert is_valid is False
    assert country is None


# =====================================================
# VAT MODE DETECTION TESTS
# =====================================================

def test_detect_vat_mode_czech_domestic():
    """Test Czech domestic B2B transaction"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer CZ", "CZ")

    mode, note = invoice_service.detect_vat_mode(supplier, customer)

    assert mode == VatMode.WITH_VAT
    assert note is None


def test_detect_vat_mode_non_vat_payer():
    """Test supplier is not VAT payer"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=False)
    customer = MockCompany("Customer CZ", "CZ")

    mode, note = invoice_service.detect_vat_mode(supplier, customer)

    assert mode == VatMode.WITHOUT_VAT
    assert "Nejsme plátci DPH" in note


def test_detect_vat_mode_reverse_charge():
    """Test EU B2B reverse charge"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True, vat_id="CZ12345678")
    customer = MockCompany("Customer DE", "DE", vat_id="DE987654321")

    mode, note = invoice_service.detect_vat_mode(supplier, customer)

    assert mode == VatMode.REVERSE_CHARGE
    assert "Reverse Charge" in note


def test_detect_vat_mode_oss():
    """Test EU B2C OSS"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer DE", "DE", vat_id=None)  # No VAT ID = consumer

    mode, note = invoice_service.detect_vat_mode(supplier, customer)

    assert mode == VatMode.OSS
    assert "DE" in note


def test_detect_vat_mode_export():
    """Test export outside EU"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer US", "US")

    mode, note = invoice_service.detect_vat_mode(supplier, customer)

    assert mode == VatMode.EXEMPT
    assert "Export" in note or "mimo EU" in note


# =====================================================
# ITEM CALCULATION TESTS
# =====================================================

def test_calculate_item_with_vat():
    """Test item calculation with VAT"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 0,
        "vat_rate": 21
    }

    result = invoice_service.calculate_item(item, VatMode.WITH_VAT)

    assert result["subtotal"] == 10000.00
    assert result["discount_amount"] == 0.00
    assert result["subtotal_after_discount"] == 10000.00
    assert result["vat_amount"] == 2100.00
    assert result["total"] == 12100.00


def test_calculate_item_with_discount():
    """Test item calculation with discount"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 10,
        "vat_rate": 21
    }

    result = invoice_service.calculate_item(item, VatMode.WITH_VAT)

    assert result["subtotal"] == 10000.00
    assert result["discount_amount"] == 1000.00
    assert result["subtotal_after_discount"] == 9000.00
    assert result["vat_amount"] == 1890.00
    assert result["total"] == 10890.00


def test_calculate_item_reverse_charge():
    """Test item calculation with reverse charge"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 0,
        "vat_rate": 21  # Will be overridden to 0
    }

    result = invoice_service.calculate_item(item, VatMode.REVERSE_CHARGE)

    assert result["subtotal"] == 10000.00
    assert result["vat_amount"] == 0.00
    assert result["total"] == 10000.00
    assert result["vat_rate"] == 0.0  # Forced to 0


def test_calculate_item_without_vat():
    """Test item calculation without VAT"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 0,
        "vat_rate": 0
    }

    result = invoice_service.calculate_item(item, VatMode.WITHOUT_VAT)

    assert result["subtotal"] == 10000.00
    assert result["vat_amount"] == 0.00
    assert result["total"] == 10000.00


def test_calculate_item_oss():
    """Test item calculation with OSS (German VAT rate)"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 0,
        "vat_rate": 19  # German rate
    }

    result = invoice_service.calculate_item(item, VatMode.OSS, customer_country="DE")

    assert result["subtotal"] == 10000.00
    assert result["vat_amount"] == 1900.00  # 19% German VAT
    assert result["total"] == 11900.00
    assert result["vat_rate"] == 19.0


# =====================================================
# INVOICE CALCULATION TESTS
# =====================================================

def test_calculate_invoice_czech_domestic():
    """Test Czech domestic invoice calculation"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer CZ", "CZ")

    items = [
        {"name": "Service A", "quantity": 1, "unit_price": 10000, "discount_percent": 0, "vat_rate": 21},
        {"name": "Service B", "quantity": 1, "unit_price": 5000, "discount_percent": 0, "vat_rate": 12},
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.WITH_VAT,
        supplier=supplier,
        customer=customer
    )

    assert result.subtotal == Decimal('15000.00')
    assert result.total_vat == Decimal('2700.00')  # 2100 + 600
    assert result.total == Decimal('17700.00')

    # Check VAT breakdown
    assert '21' in result.vat_breakdown
    assert '12' in result.vat_breakdown
    assert result.vat_breakdown['21'].base == Decimal('10000.00')
    assert result.vat_breakdown['21'].vat == Decimal('2100.00')
    assert result.vat_breakdown['12'].base == Decimal('5000.00')
    assert result.vat_breakdown['12'].vat == Decimal('600.00')


def test_calculate_invoice_reverse_charge():
    """Test EU B2B reverse charge calculation"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True, vat_id="CZ12345678")
    customer = MockCompany("Customer DE", "DE", vat_id="DE987654321")

    items = [
        {"name": "Service", "quantity": 1, "unit_price": 10000, "discount_percent": 0, "vat_rate": 0}
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.REVERSE_CHARGE,
        supplier=supplier,
        customer=customer
    )

    assert result.subtotal == Decimal('10000.00')
    assert result.total_vat == Decimal('0.00')
    assert result.total == Decimal('10000.00')
    assert result.reverse_charge_note is not None
    assert "Reverse Charge" in result.reverse_charge_note


def test_calculate_invoice_with_rounding():
    """Test invoice calculation with rounding"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer CZ", "CZ")

    items = [
        {"name": "Service", "quantity": 1, "unit_price": 10000, "discount_percent": 0, "vat_rate": 21}
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.WITH_VAT,
        supplier=supplier,
        customer=customer,
        rounding=0.52  # Round to 12150
    )

    assert result.subtotal == Decimal('10000.00')
    assert result.total_vat == Decimal('2100.00')
    assert result.total == Decimal('12100.52')  # 12100 + 0.52


def test_calculate_invoice_auto_detect_mode():
    """Test invoice calculation with auto-detect VAT mode"""
    supplier = MockCompany("Supplier CZ", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer DE", "DE", vat_id="DE987654321")

    items = [
        {"name": "Service", "quantity": 1, "unit_price": 10000, "discount_percent": 0, "vat_rate": 0}
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.WITH_VAT,  # Will be overridden
        supplier=supplier,
        customer=customer,
        auto_detect_vat_mode=True  # Auto-detect enabled
    )

    # Should detect REVERSE_CHARGE
    assert result.vat_mode == VatMode.REVERSE_CHARGE
    assert result.total_vat == Decimal('0.00')


# =====================================================
# EDGE CASES
# =====================================================

def test_calculate_item_zero_quantity():
    """Test item with zero quantity"""
    item = {
        "name": "Service",
        "quantity": 0,
        "unit_price": 1000,
        "discount_percent": 0,
        "vat_rate": 21
    }

    result = invoice_service.calculate_item(item, VatMode.WITH_VAT)

    assert result["subtotal"] == 0.00
    assert result["vat_amount"] == 0.00
    assert result["total"] == 0.00


def test_calculate_item_100_percent_discount():
    """Test item with 100% discount"""
    item = {
        "name": "Service",
        "quantity": 10,
        "unit_price": 1000,
        "discount_percent": 100,
        "vat_rate": 21
    }

    result = invoice_service.calculate_item(item, VatMode.WITH_VAT)

    assert result["subtotal"] == 10000.00
    assert result["discount_amount"] == 10000.00
    assert result["subtotal_after_discount"] == 0.00
    assert result["vat_amount"] == 0.00
    assert result["total"] == 0.00


def test_is_eu_country():
    """Test EU country detection"""
    assert invoice_service.is_eu_country("CZ") is True
    assert invoice_service.is_eu_country("DE") is True
    assert invoice_service.is_eu_country("US") is False
    assert invoice_service.is_eu_country("UK") is False  # Post-Brexit


def test_get_country_vat_rate():
    """Test VAT rate retrieval"""
    assert invoice_service.get_country_vat_rate("CZ") == 21.0
    assert invoice_service.get_country_vat_rate("DE") == 19.0
    assert invoice_service.get_country_vat_rate("HU") == 27.0  # Highest
    assert invoice_service.get_country_vat_rate("LU") == 17.0  # Lowest
    assert invoice_service.get_country_vat_rate("US") == 0.0   # Non-EU


# =====================================================
# INTEGRATION TEST
# =====================================================

def test_full_invoice_flow_czech_domestic():
    """Test complete invoice flow for Czech domestic invoice"""
    supplier = MockCompany("My Company", "CZ", is_vat_payer=True)
    customer = MockCompany("Customer CZ", "CZ")

    items = [
        {
            "name": "Web Development",
            "quantity": 40,
            "unit": "hours",
            "unit_price": 1500,
            "discount_percent": 10,
            "vat_rate": 21
        },
        {
            "name": "Hosting",
            "quantity": 12,
            "unit": "months",
            "unit_price": 500,
            "discount_percent": 0,
            "vat_rate": 21
        }
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.WITH_VAT,
        supplier=supplier,
        customer=customer,
        auto_detect_vat_mode=True
    )

    # Verify items calculation
    assert len(result.items_calculated) == 2

    # Item 1: 40h * 1500 = 60000, -10% = 54000, +21% = 65340
    item1 = result.items_calculated[0]
    assert item1["subtotal"] == 60000.00
    assert item1["discount_amount"] == 6000.00
    assert item1["subtotal_after_discount"] == 54000.00
    assert item1["vat_amount"] == 11340.00
    assert item1["total"] == 65340.00

    # Item 2: 12 * 500 = 6000, +21% = 7260
    item2 = result.items_calculated[1]
    assert item2["subtotal"] == 6000.00
    assert item2["discount_amount"] == 0.00
    assert item2["subtotal_after_discount"] == 6000.00
    assert item2["vat_amount"] == 1260.00
    assert item2["total"] == 7260.00

    # Verify totals
    assert result.subtotal == Decimal('66000.00')
    assert result.discount_amount == Decimal('6000.00')
    assert result.subtotal_after_discount == Decimal('60000.00')
    assert result.total_vat == Decimal('12600.00')
    assert result.total == Decimal('72600.00')

    # Verify VAT breakdown
    assert '21' in result.vat_breakdown
    assert result.vat_breakdown['21'].base == Decimal('60000.00')
    assert result.vat_breakdown['21'].vat == Decimal('12600.00')


def test_full_invoice_flow_eu_reverse_charge():
    """Test complete invoice flow for EU B2B reverse charge"""
    supplier = MockCompany("My Company CZ", "CZ", is_vat_payer=True, vat_id="CZ12345678")
    customer = MockCompany("Customer DE GmbH", "DE", vat_id="DE987654321")

    items = [
        {
            "name": "Software Development",
            "quantity": 80,
            "unit": "hours",
            "unit_price": 50,  # EUR
            "discount_percent": 0,
            "vat_rate": 0
        }
    ]

    result = invoice_service.calculate_invoice(
        items=items,
        vat_mode=VatMode.REVERSE_CHARGE,
        supplier=supplier,
        customer=customer
    )

    # Verify calculation
    assert result.subtotal == Decimal('4000.00')
    assert result.total_vat == Decimal('0.00')
    assert result.total == Decimal('4000.00')

    # Verify reverse charge note
    assert result.reverse_charge_note is not None
    assert "Reverse Charge" in result.reverse_charge_note
    assert "§ 92a" in result.reverse_charge_note

    # Verify VAT mode
    assert result.vat_mode == VatMode.REVERSE_CHARGE


# =====================================================
# RUN TESTS
# =====================================================

if __name__ == "__main__":
    """
    Run tests with:
    python -m pytest backend/core/tests/test_invoice_calculations.py -v
    """
    pytest.main([__file__, "-v", "--tb=short"])

"""
Invoice Calculation Service - Comprehensive EU & Czech Invoice Logic

This service handles all invoice calculations including:
- Czech domestic invoices (with/without VAT)
- EU B2B invoices (reverse charge)
- EU B2C invoices (OSS - One Stop Shop)
- Export invoices (non-EU)
- Automatic VAT rate detection
- VAT ID validation
- Invoice number generation

Author: Backend System
Version: 1.0.0
"""

from typing import Dict, List, Optional, Tuple
from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime, date
import re
import logging

from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from backend.core.models.invocie import (
    Invoice, InvoiceSequence, InvoiceType, InvoiceStatus
)
from backend.core.models.company import Company
from backend.core.models.utils import VatMode

logger = logging.getLogger(__name__)


# =====================================================
# CONSTANTS - Czech & EU VAT Rates
# =====================================================

# Czech VAT rates (2025)
CZECH_VAT_RATES = {
    "standard": 21.0,      # Základní sazba
    "reduced_1": 12.0,     # Snížená sazba
    "reduced_2": 10.0,     # Druhá snížená sazba
    "zero": 0.0            # Nulová sazba
}

# EU VAT rates by country (2025 - simplified, full list would be longer)
EU_VAT_RATES = {
    "AT": 20.0,  # Austria
    "BE": 21.0,  # Belgium
    "BG": 20.0,  # Bulgaria
    "CY": 19.0,  # Cyprus
    "CZ": 21.0,  # Czech Republic
    "DE": 19.0,  # Germany
    "DK": 25.0,  # Denmark
    "EE": 22.0,  # Estonia
    "ES": 21.0,  # Spain
    "FI": 25.5,  # Finland (highest in EU)
    "FR": 20.0,  # France
    "GR": 24.0,  # Greece
    "HR": 25.0,  # Croatia
    "HU": 27.0,  # Hungary (highest in EU)
    "IE": 23.0,  # Ireland
    "IT": 22.0,  # Italy
    "LT": 21.0,  # Lithuania
    "LU": 17.0,  # Luxembourg (lowest in EU)
    "LV": 21.0,  # Latvia
    "MT": 18.0,  # Malta
    "NL": 21.0,  # Netherlands
    "PL": 23.0,  # Poland
    "PT": 23.0,  # Portugal
    "RO": 19.0,  # Romania
    "SE": 25.0,  # Sweden
    "SI": 22.0,  # Slovenia
    "SK": 20.0,  # Slovakia
}

# EU country codes
EU_COUNTRIES = set(EU_VAT_RATES.keys())

# VAT ID format patterns by country
VAT_ID_PATTERNS = {
    "AT": r"^ATU\d{8}$",
    "BE": r"^BE0\d{9}$",
    "BG": r"^BG\d{9,10}$",
    "CY": r"^CY\d{8}[A-Z]$",
    "CZ": r"^CZ\d{8,10}$",
    "DE": r"^DE\d{9}$",
    "DK": r"^DK\d{8}$",
    "EE": r"^EE\d{9}$",
    "ES": r"^ES[A-Z0-9]\d{7}[A-Z0-9]$",
    "FI": r"^FI\d{8}$",
    "FR": r"^FR[A-Z0-9]{2}\d{9}$",
    "GR": r"^EL\d{9}$",
    "HR": r"^HR\d{11}$",
    "HU": r"^HU\d{8}$",
    "IE": r"^IE\d[A-Z0-9]\d{5}[A-Z]$",
    "IT": r"^IT\d{11}$",
    "LT": r"^LT(\d{9}|\d{12})$",
    "LU": r"^LU\d{8}$",
    "LV": r"^LV\d{11}$",
    "MT": r"^MT\d{8}$",
    "NL": r"^NL\d{9}B\d{2}$",
    "PL": r"^PL\d{10}$",
    "PT": r"^PT\d{9}$",
    "RO": r"^RO\d{2,10}$",
    "SE": r"^SE\d{12}$",
    "SI": r"^SI\d{8}$",
    "SK": r"^SK\d{10}$",
}


# =====================================================
# HELPER CLASSES
# =====================================================

class VatBreakdownItem:
    """Single VAT breakdown item (one rate)"""

    def __init__(self, rate: float):
        self.rate = float(rate)
        self.base = Decimal('0.00')
        self.vat = Decimal('0.00')
        self.total = Decimal('0.00')

    def add_amount(self, base_amount: Decimal):
        """Add amount to this VAT rate"""
        self.base += base_amount
        self.vat += base_amount * Decimal(str(self.rate / 100))
        self.total = self.base + self.vat

    def to_dict(self) -> Dict[str, float]:
        """Convert to dict for JSON storage"""
        return {
            "base": float(self.base.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "vat": float(self.vat.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "total": float(self.total.quantize(Decimal('0.01'), ROUND_HALF_UP))
        }


class InvoiceCalculationResult:
    """Result of invoice calculation"""

    def __init__(self):
        self.subtotal = Decimal('0.00')
        self.discount_amount = Decimal('0.00')
        self.subtotal_after_discount = Decimal('0.00')
        self.vat_breakdown: Dict[str, VatBreakdownItem] = {}
        self.total_vat = Decimal('0.00')
        self.total = Decimal('0.00')
        self.items_calculated: List[Dict] = []

        # EU/Czech specific
        self.vat_mode: Optional[VatMode] = None
        self.reverse_charge_note: Optional[str] = None
        self.export_declaration: Optional[str] = None
        self.vat_note: Optional[str] = None

    def to_dict(self) -> Dict:
        """Convert to dict for database storage"""
        return {
            "subtotal": float(self.subtotal.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "discount_amount": float(self.discount_amount.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "subtotal_after_discount": float(self.subtotal_after_discount.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "vat_breakdown": {
                rate: breakdown.to_dict()
                for rate, breakdown in self.vat_breakdown.items()
            },
            "total_vat": float(self.total_vat.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "total": float(self.total.quantize(Decimal('0.01'), ROUND_HALF_UP)),
            "items": self.items_calculated,
            "vat_mode": self.vat_mode.value if self.vat_mode else None,
            "reverse_charge_note": self.reverse_charge_note,
            "export_declaration": self.export_declaration,
            "vat_note": self.vat_note,
        }


# =====================================================
# VAT VALIDATION
# =====================================================

def validate_vat_id_format(vat_id: str) -> Tuple[bool, Optional[str]]:
    """
    Validate VAT ID format.

    Args:
        vat_id: VAT ID to validate (e.g., "CZ12345678")

    Returns:
        Tuple of (is_valid, country_code)

    Examples:
        >>> validate_vat_id_format("CZ12345678")
        (True, "CZ")
        >>> validate_vat_id_format("INVALID")
        (False, None)
    """
    if not vat_id or len(vat_id) < 3:
        return False, None

    # Extract country code (first 2 chars)
    country_code = vat_id[:2].upper()

    # Check if country has a pattern defined
    if country_code not in VAT_ID_PATTERNS:
        return False, None

    # Validate against pattern
    pattern = VAT_ID_PATTERNS[country_code]
    is_valid = bool(re.match(pattern, vat_id.upper()))

    return is_valid, country_code if is_valid else None


def is_eu_country(country_code: str) -> bool:
    """
    Check if country is in EU.

    Args:
        country_code: 2-letter ISO country code

    Returns:
        True if country is in EU
    """
    return country_code.upper() in EU_COUNTRIES


def get_country_vat_rate(country_code: str) -> float:
    """
    Get standard VAT rate for country.

    Args:
        country_code: 2-letter ISO country code

    Returns:
        VAT rate (e.g., 21.0 for CZ)
    """
    return EU_VAT_RATES.get(country_code.upper(), 0.0)


# =====================================================
# INVOICE NUMBER GENERATION
# =====================================================

def generate_invoice_number(
    db: Session,
    invoice_type: InvoiceType,
    year: Optional[int] = None
) -> str:
    """
    Generate next invoice number.

    Format:
    - FV{YYYY}{NNNN} for invoices (e.g., FV20250001)
    - PF{YYYY}{NNNN} for proforma
    - D{YYYY}{NNNN} for credit notes
    - V{YYYY}{NNNN} for debit notes
    - P{YYYY}{NNNN} for receipts

    Args:
        db: Database session
        invoice_type: Type of invoice
        year: Year (default: current year)

    Returns:
        Generated invoice number
    """
    if year is None:
        year = datetime.utcnow().year

    # Get or create sequence
    sequence = db.query(InvoiceSequence).filter(
        InvoiceSequence.invoice_type == invoice_type,
        InvoiceSequence.year == year
    ).first()

    if not sequence:
        # Define prefixes
        prefixes = {
            InvoiceType.INVOICE: "FV",
            InvoiceType.PROFORMA: "PF",
            InvoiceType.CREDIT_NOTE: "D",
            InvoiceType.DEBIT_NOTE: "V",
            InvoiceType.RECEIPT: "P",
        }

        sequence = InvoiceSequence(
            invoice_type=invoice_type,
            year=year,
            prefix=prefixes.get(invoice_type, "X"),
            last_number=0
        )
        db.add(sequence)
        db.flush()

    # Generate number
    invoice_number = sequence.get_next_number()

    # Save sequence
    db.commit()

    logger.info(f"Generated invoice number: {invoice_number}")

    return invoice_number


# =====================================================
# VAT MODE DETECTION
# =====================================================

def detect_vat_mode(
    supplier: Company,
    customer: Company
) -> Tuple[VatMode, Optional[str]]:
    """
    Automatically detect VAT mode based on supplier and customer.

    Args:
        supplier: Supplier company
        customer: Customer company

    Returns:
        Tuple of (vat_mode, vat_note)

    Logic:
    1. Supplier not VAT payer -> WITHOUT_VAT
    2. Both CZ, supplier is VAT payer -> WITH_VAT
    3. Supplier CZ, Customer EU B2B (has VAT ID) -> REVERSE_CHARGE
    4. Supplier CZ, Customer EU B2C (no VAT ID) -> OSS
    5. Supplier CZ, Customer non-EU -> EXEMPT (export)
    """
    supplier_country = (supplier.address_country or "CZ").upper()
    customer_country = (customer.address_country or "CZ").upper()

    # 1. Supplier is not VAT payer
    if not supplier.is_vat_payer:
        return VatMode.WITHOUT_VAT, "Nejsme plátci DPH"

    # 2. Both Czech, supplier is VAT payer
    if supplier_country == "CZ" and customer_country == "CZ":
        return VatMode.WITH_VAT, None

    # 3. Customer is EU (not CZ)
    if is_eu_country(customer_country) and customer_country != supplier_country:
        # Check if customer has valid VAT ID (B2B)
        if customer.vat_id:
            # Validate format
            is_valid, _ = validate_vat_id_format(customer.vat_id)
            if is_valid:
                # EU B2B - Reverse Charge
                return (
                    VatMode.REVERSE_CHARGE,
                    "Přenesená daňová povinnost dle § 92a ZDPH - Reverse Charge podle čl. 196 Směrnice 2006/112/ES"
                )

        # EU B2C - OSS
        return (
            VatMode.OSS,
            f"Dodání do {customer_country} - aplikována sazba DPH {get_country_vat_rate(customer_country)}%"
        )

    # 4. Customer is non-EU
    if not is_eu_country(customer_country):
        return (
            VatMode.EXEMPT,
            "Export zboží/služeb mimo EU - osvobozeno od DPH dle § 64 ZDPH"
        )

    # Default - WITH_VAT
    return VatMode.WITH_VAT, None


# =====================================================
# ITEM CALCULATION
# =====================================================

def calculate_item(
    item: Dict,
    vat_mode: VatMode,
    customer_country: Optional[str] = None
) -> Dict:
    """
    Calculate single invoice item with all amounts.

    Args:
        item: Item dict with quantity, unit_price, discount_percent, vat_rate
        vat_mode: VAT mode
        customer_country: Customer country code (for OSS)

    Returns:
        Item dict with calculated fields
    """
    # Parse values
    quantity = Decimal(str(item.get('quantity', 0) or 0))
    unit_price = Decimal(str(item.get('unit_price', 0) or 0))
    discount_percent = Decimal(str(item.get('discount_percent', 0) or 0))
    vat_rate = Decimal(str(item.get('vat_rate', 0) or 0))

    # Calculate subtotal
    subtotal = quantity * unit_price

    # Calculate discount
    discount_amount = subtotal * (discount_percent / Decimal('100'))

    # Calculate subtotal after discount
    subtotal_after_discount = subtotal - discount_amount

    # Calculate VAT based on mode
    vat_amount = Decimal('0.00')

    if vat_mode == VatMode.WITH_VAT:
        # Normal VAT calculation
        vat_amount = subtotal_after_discount * (vat_rate / Decimal('100'))

    elif vat_mode == VatMode.REVERSE_CHARGE:
        # Reverse charge - 0% VAT
        vat_rate = Decimal('0.00')
        vat_amount = Decimal('0.00')

    elif vat_mode == VatMode.OSS:
        # OSS - use customer country VAT rate
        if customer_country:
            oss_vat_rate = Decimal(str(get_country_vat_rate(customer_country)))
            vat_rate = oss_vat_rate
            vat_amount = subtotal_after_discount * (vat_rate / Decimal('100'))

    elif vat_mode == VatMode.EXEMPT:
        # Export - 0% VAT
        vat_rate = Decimal('0.00')
        vat_amount = Decimal('0.00')

    elif vat_mode == VatMode.WITHOUT_VAT:
        # No VAT
        vat_rate = Decimal('0.00')
        vat_amount = Decimal('0.00')

    # Calculate total
    total = subtotal_after_discount + vat_amount

    # Build result (round to 2 decimals)
    result = dict(item)
    result.update({
        'quantity': float(quantity),
        'unit_price': float(unit_price.quantize(Decimal('0.01'), ROUND_HALF_UP)),
        'discount_percent': float(discount_percent),
        'vat_rate': float(vat_rate),
        'subtotal': float(subtotal.quantize(Decimal('0.01'), ROUND_HALF_UP)),
        'discount_amount': float(discount_amount.quantize(Decimal('0.01'), ROUND_HALF_UP)),
        'subtotal_after_discount': float(subtotal_after_discount.quantize(Decimal('0.01'), ROUND_HALF_UP)),
        'vat_amount': float(vat_amount.quantize(Decimal('0.01'), ROUND_HALF_UP)),
        'total': float(total.quantize(Decimal('0.01'), ROUND_HALF_UP)),
    })

    return result


# =====================================================
# INVOICE CALCULATION
# =====================================================

def calculate_invoice(
    items: List[Dict],
    vat_mode: VatMode,
    supplier: Company,
    customer: Company,
    rounding: float = 0.0,
    auto_detect_vat_mode: bool = False
) -> InvoiceCalculationResult:
    """
    Calculate complete invoice with all totals and VAT breakdown.

    Args:
        items: List of invoice items
        vat_mode: VAT mode
        supplier: Supplier company
        customer: Customer company
        rounding: Rounding amount
        auto_detect_vat_mode: Auto-detect VAT mode (overrides vat_mode)

    Returns:
        InvoiceCalculationResult with all calculated values

    Examples:
        >>> # Czech domestic invoice
        >>> items = [{"name": "Service", "quantity": 1, "unit_price": 10000, "vat_rate": 21}]
        >>> result = calculate_invoice(items, VatMode.WITH_VAT, supplier, customer)
        >>> result.total  # 12100.00

        >>> # EU reverse charge
        >>> result = calculate_invoice(items, VatMode.REVERSE_CHARGE, supplier, customer_de)
        >>> result.total  # 10000.00 (0% VAT)
        >>> result.reverse_charge_note  # "Reverse charge..."
    """
    result = InvoiceCalculationResult()

    # Auto-detect VAT mode if requested
    if auto_detect_vat_mode:
        detected_mode, detected_note = detect_vat_mode(supplier, customer)
        vat_mode = detected_mode
        result.vat_note = detected_note

    result.vat_mode = vat_mode

    # Get customer country for OSS
    customer_country = (customer.address_country or "CZ").upper()

    # Calculate each item
    for item in items:
        calculated_item = calculate_item(item, vat_mode, customer_country)
        result.items_calculated.append(calculated_item)

        # Add to totals
        result.subtotal += Decimal(str(calculated_item['subtotal']))
        result.discount_amount += Decimal(str(calculated_item['discount_amount']))
        result.subtotal_after_discount += Decimal(str(calculated_item['subtotal_after_discount']))

        # Add to VAT breakdown
        vat_rate_key = str(int(calculated_item['vat_rate']))
        if vat_rate_key not in result.vat_breakdown:
            result.vat_breakdown[vat_rate_key] = VatBreakdownItem(calculated_item['vat_rate'])

        result.vat_breakdown[vat_rate_key].add_amount(
            Decimal(str(calculated_item['subtotal_after_discount']))
        )

    # Calculate total VAT
    result.total_vat = sum(
        breakdown.vat for breakdown in result.vat_breakdown.values()
    )

    # Calculate total
    rounding_decimal = Decimal(str(rounding))
    result.total = result.subtotal_after_discount + result.total_vat + rounding_decimal

    # Set specific notes based on VAT mode
    if vat_mode == VatMode.REVERSE_CHARGE:
        result.reverse_charge_note = (
            "Přenesená daňová povinnost - daň odvede zákazník dle § 92a ZDPH. "
            "Reverse Charge podle čl. 196 Směrnice 2006/112/ES."
        )

    elif vat_mode == VatMode.EXEMPT:
        result.export_declaration = (
            "Export zboží/služeb mimo Evropskou unii. "
            "Dodání je osvobozeno od DPH dle § 64 zákona o DPH."
        )

    elif vat_mode == VatMode.WITHOUT_VAT:
        if not result.vat_note:
            result.vat_note = "Nejsme plátci DPH"

    logger.info(
        f"Invoice calculated: mode={vat_mode.value}, "
        f"subtotal={result.subtotal}, vat={result.total_vat}, total={result.total}"
    )

    return result


# =====================================================
# INVOICE VALIDATION
# =====================================================

def validate_invoice_data(
    supplier: Company,
    customer: Company,
    items: List[Dict],
    vat_mode: VatMode
) -> None:
    """
    Validate invoice data before creation.

    Args:
        supplier: Supplier company
        customer: Customer company
        items: List of items
        vat_mode: VAT mode

    Raises:
        HTTPException: If validation fails
    """
    # Check supplier
    if not supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dodavatel nenalezen"
        )

    # Check customer
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Odběratel nenalezen"
        )

    # Check items
    if not items or len(items) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Faktura musí obsahovat alespoň jednu položku"
        )

    # Validate VAT rates for Czech invoices
    if vat_mode == VatMode.WITH_VAT:
        supplier_country = (supplier.address_country or "CZ").upper()
        if supplier_country == "CZ":
            valid_rates = set(CZECH_VAT_RATES.values())
            for item in items:
                vat_rate = float(item.get('vat_rate', 0))
                if vat_rate not in valid_rates:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Neplatná sazba DPH: {vat_rate}%. Platné sazby: {sorted(valid_rates)}"
                    )

    # Validate reverse charge
    if vat_mode == VatMode.REVERSE_CHARGE:
        if not customer.vat_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Reverse charge vyžaduje DIČ odběratele"
            )

        # Validate VAT ID format
        is_valid, _ = validate_vat_id_format(customer.vat_id)
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Neplatný formát DIČ: {customer.vat_id}"
            )

    logger.info("Invoice data validation passed")


# =====================================================
# CONVENIENCE FUNCTIONS
# =====================================================

def copy_company_data(company: Company, prefix: str) -> Dict:
    """
    Copy company data to invoice fields.

    Args:
        company: Company object
        prefix: Field prefix ("supplier" or "customer")

    Returns:
        Dict with prefixed company fields
    """
    return {
        f"{prefix}_name": company.name,
        f"{prefix}_legal_name": company.legal_name,
        f"{prefix}_ico": company.ico,
        f"{prefix}_dic": company.dic,
        f"{prefix}_vat_id": company.vat_id,
        f"{prefix}_address_street": company.address_street,
        f"{prefix}_address_city": company.address_city,
        f"{prefix}_address_zip": company.address_zip,
        f"{prefix}_address_country": company.address_country,
        f"{prefix}_address_country_name": company.address_country_name,
        f"{prefix}_email": company.email,
        f"{prefix}_phone": company.phone,
    }


def prepare_invoice_data(
    db: Session,
    supplier_id: int,
    customer_id: int,
    items: List[Dict],
    invoice_type: InvoiceType,
    issue_date: date,
    due_date: date,
    vat_mode: Optional[VatMode] = None,
    auto_detect_vat_mode: bool = True,
    **kwargs
) -> Dict:
    """
    Prepare complete invoice data for creation.

    This is the main function to use from routers - it handles everything:
    - Loading companies
    - Validating data
    - Detecting VAT mode
    - Calculating totals
    - Generating invoice number
    - Copying company data

    Args:
        db: Database session
        supplier_id: Supplier company ID
        customer_id: Customer company ID
        items: List of items
        invoice_type: Type of invoice
        issue_date: Issue date
        due_date: Due date
        vat_mode: VAT mode (optional if auto_detect_vat_mode=True)
        auto_detect_vat_mode: Auto-detect VAT mode
        **kwargs: Additional invoice fields

    Returns:
        Dict ready for Invoice(**data) creation
    """
    # Load companies
    supplier = db.query(Company).filter(Company.id == supplier_id).first()
    customer = db.query(Company).filter(Company.id == customer_id).first()

    # Determine VAT mode
    if auto_detect_vat_mode and vat_mode is None:
        vat_mode, _ = detect_vat_mode(supplier, customer)
    elif vat_mode is None:
        vat_mode = VatMode.WITH_VAT

    # Validate
    validate_invoice_data(supplier, customer, items, vat_mode)

    # Calculate
    rounding = float(kwargs.get('rounding', 0) or 0)
    calculation = calculate_invoice(
        items=items,
        vat_mode=vat_mode,
        supplier=supplier,
        customer=customer,
        rounding=rounding,
        auto_detect_vat_mode=auto_detect_vat_mode
    )

    # Generate invoice number
    invoice_number = kwargs.get('invoice_number')
    if not invoice_number:
        invoice_number = generate_invoice_number(db, invoice_type)

    # Generate variable symbol
    variable_symbol = kwargs.get('variable_symbol')
    if not variable_symbol:
        variable_symbol = ''.join(filter(str.isdigit, invoice_number))

    # Prepare data
    invoice_data = {
        'invoice_type': invoice_type,
        'invoice_number': invoice_number,
        'variable_symbol': variable_symbol,
        'supplier_id': supplier_id,
        'customer_id': customer_id,
        'issue_date': issue_date,
        'due_date': due_date,
        'tax_date': kwargs.get('tax_date') or issue_date,
        'status': InvoiceStatus.DRAFT,
    }

    # Copy supplier data
    supplier_data = copy_company_data(supplier, 'supplier')
    supplier_data.update({
        'supplier_is_vat_payer': supplier.is_vat_payer,
        'supplier_website': supplier.website,
        'supplier_bank_name': supplier.bank_name,
        'supplier_bank_account': supplier.bank_account,
        'supplier_bank_iban': supplier.bank_iban,
        'supplier_bank_swift': supplier.bank_swift,
    })
    invoice_data.update(supplier_data)

    # Copy customer data
    customer_data = copy_company_data(customer, 'customer')
    invoice_data.update(customer_data)

    # Add calculation results
    calc_dict = calculation.to_dict()
    invoice_data.update({
        'items': calc_dict['items'],
        'subtotal': calc_dict['subtotal'],
        'discount_amount': calc_dict['discount_amount'],
        'subtotal_after_discount': calc_dict['subtotal_after_discount'],
        'vat_breakdown': calc_dict['vat_breakdown'],
        'total_vat': calc_dict['total_vat'],
        'total': calc_dict['total'],
        'vat_mode': vat_mode,
        'vat_note': calc_dict['vat_note'] or kwargs.get('vat_note'),
    })

    # Add EU-specific fields
    if calculation.reverse_charge_note:
        invoice_data['vat_note'] = calculation.reverse_charge_note

    if calculation.export_declaration:
        invoice_data['notes'] = (
            (kwargs.get('notes', '') + '\n\n' if kwargs.get('notes') else '') +
            calculation.export_declaration
        )

    # Add other kwargs
    allowed_fields = {
        'currency', 'exchange_rate', 'payment_method', 'rounding',
        'header_text', 'footer_text', 'notes', 'internal_notes',
        'payment_instructions', 'shipping_name', 'shipping_street',
        'shipping_city', 'shipping_zip', 'shipping_country',
        'shipping_country_name', 'tags', 'custom_fields',
        'order_number', 'contract_number', 'constant_symbol',
        'specific_symbol', 'proforma_id', 'deal_id', 'created_by'
    }

    for field in allowed_fields:
        if field in kwargs and kwargs[field] is not None:
            invoice_data[field] = kwargs[field]

    logger.info(
        f"Prepared invoice data: number={invoice_number}, "
        f"type={invoice_type.value}, mode={vat_mode.value}, total={invoice_data['total']}"
    )

    return invoice_data

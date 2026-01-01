# Importuj Base
from backend.core.models.base import Base

#TOTO JE DŮLEŽITÉ - importuj všechny modely
# Tímto je řekneš SQLAlchemy, že existují
import backend.core.models.auth
import backend.core.models.invocie
import backend.core.models.deal
import backend.core.models.lead
import backend.core.models.company
import backend.core.models.product
import backend.core.models.contact
import backend.core.models.activity
import backend.core.models.note
import backend.core.models.dashboard
import backend.apps.doc.model
import backend.apps.templates.model

from enum import Enum


class Role(str, Enum):
    STUDENT = "STUDENT"
    COMPANY = "COMPANY"


class CvEntryType(str, Enum):
    EDUCATION = "EDUCATION"
    EXPERIENCE = "EXPERIENCE"
    PROJECT = "PROJECT"


class OfferType(str, Enum):
    STAGE = "STAGE"
    PFE = "PFE"


class OfferStatus(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"


class ApplicationStatus(str, Enum):
    RECUE = "RECUE"
    EN_ETUDE = "EN_ETUDE"
    ENTRETIEN = "ENTRETIEN"
    ACCEPTEE = "ACCEPTEE"
    REFUSEE = "REFUSEE"

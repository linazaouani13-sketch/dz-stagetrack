# Class Diagram: DZ-StageTrack

```mermaid
classDiagram
    class User {
        +int id
        +string email
        +string? password_hash
        +string? google_id
        +Role role
        +datetime created_at
    }
    class StudentProfile {
        +int id
        +int user_id
        +string first_name
        +string last_name
        +int university_id
        +int specialty_id
        +string github_username
        +text bio
    }
    class CompanyProfile {
        +int id
        +int user_id
        +string name
        +text description
        +string website
        +string city
    }
    class University {
        +int id
        +string name
        +string city
    }
    class Specialty {
        +int id
        +string name
        +string field
    }
    class Skill {
        +int id
        +string name
    }
    class CvEntry {
        +int id
        +int student_id
        +CvEntryType type
        +string title
        +string organization
        +date start_date
        +date end_date
        +text description
    }
    class GithubCache {
        +int id
        +int student_id
        +string username
        +json repos
        +json top_languages
        +datetime fetched_at
    }
    class Offer {
        +int id
        +int company_id
        +string title
        +text description
        +string location
        +int duration_months
        +OfferType type
        +OfferStatus status
        +date deadline
        +datetime created_at
        +is_open_to(university_id) bool
    }
    class Application {
        +int id
        +int offer_id
        +int student_id
        +ApplicationStatus status
        +text message
        +datetime applied_at
        +datetime updated_at
        +can_transition_to(new_status) bool
        +transition_to(new_status) void
    }
    class Role {
        <<enumeration>>
        STUDENT
        COMPANY
    }
    class CvEntryType {
        <<enumeration>>
        EDUCATION
        EXPERIENCE
        PROJECT
    }
    class OfferType {
        <<enumeration>>
        STAGE
        PFE
    }
    class OfferStatus {
        <<enumeration>>
        OPEN
        CLOSED
    }
    class ApplicationStatus {
        <<enumeration>>
        RECUE
        EN_ETUDE
        ENTRETIEN
        ACCEPTEE
        REFUSEE
    }

    User "1" -- "0..1" StudentProfile : has
    User "1" -- "0..1" CompanyProfile : has
    University "1" -- "*" StudentProfile : studies at
    Specialty "1" -- "*" StudentProfile : majors in
    StudentProfile "1" -- "*" CvEntry : has
    StudentProfile "1" -- "0..1" GithubCache : cached data
    StudentProfile "*" -- "*" Skill : has
    CompanyProfile "1" -- "*" Offer : publishes
    Offer "*" -- "*" Skill : requires
    Offer "*" -- "*" University : restricted to
    Offer "1" -- "*" Application : receives
    StudentProfile "1" -- "*" Application : submits
    User ..> Role
    CvEntry ..> CvEntryType
    Offer ..> OfferType
    Offer ..> OfferStatus
    Application ..> ApplicationStatus
```

## Design notes
- Many-to-many links (StudentProfile-Skill, Offer-Skill, Offer-University) become association tables in the database.
- An Offer with no restricted universities is open to all.
- Unique constraint on Application (offer_id, student_id).
- The matching score is computed by a service, not stored.
- Allowed Application transitions: RECUE -> EN_ETUDE -> ENTRETIEN -> ACCEPTEE or REFUSEE (to be detailed in the state machine diagram).

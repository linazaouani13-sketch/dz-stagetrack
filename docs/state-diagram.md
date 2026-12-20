# State Diagram: Application

```mermaid
stateDiagram-v2
    [*] --> RECUE : student applies [offer open, deadline not passed, university allowed, no previous application]
    RECUE --> EN_ETUDE : company starts review [company owns the offer]
    EN_ETUDE --> ENTRETIEN : company schedules interview [company owns the offer]
    ENTRETIEN --> ACCEPTEE : company accepts [company owns the offer]
    ENTRETIEN --> REFUSEE : company rejects [company owns the offer]
    ACCEPTEE --> [*]
    REFUSEE --> [*]
```

## Allowed transitions

| From | To |
|---|---|
| (new) | RECUE |
| RECUE | EN_ETUDE |
| EN_ETUDE | ENTRETIEN |
| ENTRETIEN | ACCEPTEE |
| ENTRETIEN | REFUSEE |

## Rules
- Any other transition is illegal and must be refused by the service layer with HTTP 409 Conflict.
- ACCEPTEE and REFUSEE are final states: no further change.
- Only the company that owns the offer can change the status (403 otherwise).
- Open question for the professor: can a rejection happen before the interview?

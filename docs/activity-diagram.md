# Activity Diagram: University filtering and matching score

```mermaid
flowchart TD
    A([Student views or applies to an offer]) --> B{"Offer OPEN and deadline not passed?"}
    B -->|No| X1([404 Not found])
    B -->|Yes| C{"Offer university list empty?"}
    C -->|Yes| E["Normalize student skills and offer skills"]
    C -->|No| D{"Student university in the list?"}
    D -->|No| X2([403 Not eligible])
    D -->|Yes| E
    E --> F{"Offer has required skills?"}
    F -->|No| G["Score = none"]
    F -->|Yes| H["matched = intersection, missing = offer skills minus student skills"]
    H --> I["score = round half up of 100 x matched / required"]
    G --> J([Return result])
    I --> J
```

## Notes
- The score is computed on demand, never stored.
- An offer with no university restriction is open to every student.

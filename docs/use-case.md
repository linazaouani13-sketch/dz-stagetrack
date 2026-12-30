# Use Case Diagram: DZ-StageTrack

```mermaid
flowchart LR
    S([Student])
    C([Company])
    G([GitHub API])

    subgraph SYS[DZ-StageTrack]
        UC1([Register / Log in])
        UC15([Se connecter avec Google])
        UC2([Manage student profile])
        UC3([Fill structured CV])
        UC4([Link GitHub account])
        UC5([Fetch repos and languages])
        UC6([Browse and search offers])
        UC7([View matching score])
        UC8([Apply in one click])
        UC9([Track my applications])
        UC10([Manage company profile])
        UC11([Publish an offer])
        UC12([Restrict offer to partner universities])
        UC13([View applications received])
        UC14([Change application status])
        UC16([Consulter la vue d'ensemble])
        UC17([Consulter le profil d'un candidat])
    end

    S --- UC1
    S --- UC15
    S --- UC2
    S --- UC3
    S --- UC4
    S --- UC6
    S --- UC8
    S --- UC9
    S --- UC16

    C --- UC1
    C --- UC15
    C --- UC10
    C --- UC11
    C --- UC13
    C --- UC14
    C --- UC16
    C --- UC17

    UC15 -.->|extend| UC1
    UC4 -.->|include| UC5
    UC6 -.->|include| UC7
    UC12 -.->|extend| UC11
    UC5 --- G
```

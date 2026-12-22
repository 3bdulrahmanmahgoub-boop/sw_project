
# Design

## Use Case Diagram
```mermaid
flowchart LR
  R((Receptionist))
  A((Admin))
  R --> L[Log in]
  R --> G[Manage guests]
  R --> B[Manage reservations]
  R --> C[Check in / out]
  R --> I[Generate invoice]
  A --> L
  A --> M[Manage rooms]
  A --> S[Manage staff]
  A --> P[View reports]
  A -. inherits .-> R
```

## Class Diagram
```mermaid
classDiagram
  class User {
    +id
    +username
    +passwordHash
    +role
    +login()
  }
  class Guest {
    +id
    +name
    +phone
  }
  class Room {
    +id
    +number
    +type
    +price
    +status
  }
  class Reservation {
    +id
    +checkIn
    +checkOut
    +status
    +cancel()
  }
  class Invoice {
    +id
    +total
    +issuedAt
  }
  Guest "1" --> "*" Reservation
  Room "1" --> "*" Reservation
  User "1" --> "*" Reservation : creates
  Reservation "1" --> "0..1" Invoice
```

## ERD
```mermaid
erDiagram
  USERS ||--o{ RESERVATIONS : creates
  GUESTS ||--o{ RESERVATIONS : makes
  ROOMS ||--o{ RESERVATIONS : has
  RESERVATIONS ||--o| INVOICES : produces
```

## Sequence Diagram: Create Reservation
```mermaid
sequenceDiagram
  actor R as Receptionist
  participant UI as React
  participant API as Express
  participant DB as SQLite
  R->>UI: Enter guest, room, dates
  UI->>API: POST /reservations
  API->>DB: Check overlapping bookings
  alt Room available
    API->>DB: Insert reservation
    API-->>UI: 201 Created
  else Room taken
    API-->>UI: 409 Conflict
  end
```

## State Diagram: Reservation
```mermaid
stateDiagram-v2
  [*] --> Booked
  Booked --> CheckedIn
  Booked --> Cancelled
  CheckedIn --> CheckedOut
  Cancelled --> [*]
  CheckedOut --> [*]
```

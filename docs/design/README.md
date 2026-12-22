# Design

## Use Case Diagram
```mermaid
flowchart LR
  R((Receptionist))
  A((Admin))
  R --> L[Log in]
  R --> B[Book room]
  R --> C[Check in / out]
  R --> M[Book maintenance]
  R --> I[Issue and print invoice]
  R --> E[Export daily Excel sheet]
  A -. inherits .-> R
  A --> O[Add / delete rooms]
  A --> H[View history and room changes]
  A --> K[Manage housekeeping]
```

## Class Diagram
```mermaid
classDiagram
  class User {
    +id
    +username
    +passwordHash
    +role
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
    +guestName
    +checkIn
    +checkOut
    +status
  }
  class Invoice {
    +id
    +total
    +issuedAt
  }
  class MaintenanceBooking {
    +id
    +startDate
    +endDate
  }
  class HousekeepingTask {
    +id
    +status
  }
  class HistoryEntry {
    +id
    +action
    +createdAt
  }
  Room "1" --> "*" Reservation
  Room "1" --> "*" MaintenanceBooking
  Room "1" --> "*" HousekeepingTask
  Room "1" --> "*" HistoryEntry
  User "1" --> "*" HistoryEntry
  Reservation "1" --> "0..1" Invoice
```

## ERD
```mermaid
erDiagram
  ROOMS ||--o{ RESERVATIONS : has
  ROOMS ||--o{ MAINTENANCE_BOOKINGS : has
  ROOMS ||--o{ HOUSEKEEPING_TASKS : needs
  ROOMS ||--o{ HISTORY : logs
  USERS ||--o{ HISTORY : performs
  RESERVATIONS ||--o| INVOICES : produces
```

## Sequence Diagram: Book Room
```mermaid
sequenceDiagram
  actor R as Receptionist
  participant UI as React
  participant API as Express
  participant DB as SQLite
  R->>UI: Enter guest, room, dates
  UI->>API: POST /reservations
  API->>DB: Check room availability
  alt Room available
    API->>DB: Save reservation and history
    API-->>UI: 201 Created
  else Room not available
    API-->>UI: 409 Conflict
  end
```

## State Diagram: Room
```mermaid
stateDiagram-v2
  [*] --> Available
  Available --> Occupied : check in
  Occupied --> Cleaning : check out
  Cleaning --> Available : cleaned
  Available --> Maintenance : maintenance starts
  Maintenance --> Available : maintenance ends
```

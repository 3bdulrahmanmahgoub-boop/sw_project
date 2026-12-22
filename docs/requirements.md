# Requirements: GrandStay PMS

## Stakeholders

| Stakeholder | Interest |
|---|---|
| Receptionist | Fast and correct daily operations |
| Manager | Room setup, staff accounts, reports |
| Guest | Accurate booking and bill |
| Course instructor | Evaluates process and deliverables |

## Roles
- **Receptionist:** manages guests, reservations, check-in/out and invoices.
- **Admin (manager):** everything above, plus rooms, staff and reports.

Guests do not log in.

## User Stories

| ID | Story | Priority | Acceptance criteria |
|---|---|---|---|
| US-01 | As a staff member, I want to log in so that only staff access the system. | Must | Wrong credentials are rejected |
| US-02 | As an admin, I want to add and edit rooms so that the inventory is correct. | Must | Room numbers are unique |
| US-03 | As a receptionist, I want to see available rooms for given dates so that I can offer them. | Must | Booked rooms are hidden |
| US-04 | As a receptionist, I want to register a guest so that their details are saved. | Must | Name and phone are required |
| US-05 | As a receptionist, I want to create a reservation so that a room is held. | Must | Overlapping bookings are blocked |
| US-06 | As a receptionist, I want to cancel a reservation so that the room is freed. | Should | Room becomes available again |
| US-07 | As a receptionist, I want to check a guest in so that room status is current. | Must | Room becomes Occupied |
| US-08 | As a receptionist, I want to check a guest out so that the stay is closed. | Must | Room becomes Cleaning |
| US-09 | As a receptionist, I want to generate an invoice so that the guest can pay. | Must | Total = nights x room price |
| US-10 | As an admin, I want to see occupancy and revenue so that I can follow performance. | Could | Figures match stored bookings |
| US-11 | As an admin, I want to manage staff accounts so that access is controlled. | Should | Disabled accounts cannot log in |

## Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | Passwords are stored hashed. |
| NFR-02 | Protected API routes require authentication and check the role. |
| NFR-03 | Common pages load in under 2 seconds on a local network. |
| NFR-04 | The interface works on desktop and tablet screens. |
| NFR-05 | All input is validated on the server. |

## MoSCoW Summary
- **Must:** US-01 to US-05, US-07 to US-09
- **Should:** US-06, US-11
- **Could:** US-10
- **Won't (this version):** online payments, mobile app, multiple branches

## MVP
All **Must** stories.

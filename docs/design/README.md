# Requirements: GrandStay PMS

## Stakeholders

| Stakeholder | Interest |
|---|---|
| Receptionist | Fast and correct daily operations |
| Admin | Room setup, history and housekeeping |
| Guest | Accurate booking and invoice |
| Course instructor | Evaluates process and deliverables |

## Roles
- **Receptionist:** reservations, check-in/out, maintenance booking, invoices and the daily report.
- **Admin:** everything above, plus room management, history, tasks and housekeeping.

Guests do not log in.

## User Stories

| ID | Story | Priority | Acceptance criteria |
|---|---|---|---|
| US-01 | As a staff member, I want to log in so that I get the features of my role. | Must | Wrong credentials are rejected |
| US-02 | As a receptionist, I want to book a room so that it is held for a guest. | Must | Overlapping bookings are blocked |
| US-03 | As a receptionist, I want to check a guest in so that room status is current. | Must | Room becomes Occupied |
| US-04 | As a receptionist, I want to check a guest out so that the stay is closed. | Must | Room becomes Cleaning |
| US-05 | As a receptionist, I want to book a room for maintenance so that it is not sold. | Must | Room cannot be booked in that period |
| US-06 | As a receptionist, I want to issue and print an invoice so that the guest gets a copy. | Must | Invoice shows stay details and total |
| US-07 | As a receptionist, I want to export an end-of-day Excel sheet so that the day is recorded. | Must | File contains the day's operations |
| US-08 | As an admin, I want to add and delete rooms so that the room list is correct. | Must | Room numbers are unique |
| US-09 | As an admin, I want to view the history so that I can follow what happened. | Should | Entries show date and action |
| US-10 | As an admin, I want to see the latest changes of each room so that I can track it. | Should | Changes are listed per room |
| US-11 | As an admin, I want to manage housekeeping tasks so that rooms are cleaned. | Should | A cleaned room becomes Available |

## Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-01 | Passwords are stored hashed. |
| NFR-02 | Protected API routes require authentication and check the role. |
| NFR-03 | Common pages load in under 2 seconds on a local network. |
| NFR-04 | The interface works on desktop and tablet screens. |
| NFR-05 | All input is validated on the server. |

## MoSCoW Summary
- **Must:** US-01 to US-08
- **Should:** US-09 to US-11
- **Won't (this version):** online payments, mobile app, multiple branches

## MVP
All **Must** stories.

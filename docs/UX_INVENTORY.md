# UX inventory

## Admin dashboard

| Screen | Element | Action | Issues | Fix |
| --- | --- | --- | --- | --- |
| Login | Email input | Enter email | Placeholder only, no label | Add label |
| Login | Password input | Enter password | No show/hide toggle | Add toggle |
| Login | Sign in button | Authenticate | Generic label | Rename to "Sign in" |
| Dashboard | Summary cards | View counts | Static, no refresh indicator | Add refresh + timestamp |
| Dashboard | Live map | View jeeps | No legend | Add legend |
| Sidebar | Nav links | Navigate | Grouped now, SOS badge added | Done |
| Stops | New stop button | Open modal | Clear | Keep |
| Stops | Stop list items | Select stop | Small tap target | Increase padding |
| Stops | Edit stop button | Open edit modal | Clear | Keep |
| Stops | Disable button | Soft-disable | Danger style, close to Delete | Add spacing |
| Stops | Delete button | Hard-ish delete | Added with confirmation | Done |
| Stops | Location picker | Search + map | New, works well | Keep |
| Stops | Lat/Lng inputs | Manual coords | Inline validation added | Keep |
| Routes | Create route | Open modal | Clear | Keep |
| Routes | Stop ordering | Reorder stops | Drag-free, unclear | Add helper text |
| Jeepneys | Create/edit | Modal form | Consistent | Keep |
| Drivers | Approve button | Approve driver | Clear | Keep |
| Drivers | Reject button | Reject driver | Danger style | Keep |
| Reports | Status filter | Filter | Clear | Keep |
| Reports | Triage actions | Update status | Clear | Keep |
| SOS | Acknowledge/resolve | Update SOS | Clear danger styling | Keep |
| Settings | Profile form | Update profile | Clear | Keep |

## Mobile - Student

| Screen | Element | Action | Issues | Fix |
| --- | --- | --- | --- | --- |
| Login | Email/password inputs | Authenticate | Labels exist, good | Keep |
| Login | Sign in button | Authenticate | Clear | Keep |
| Home | Map | View jeeps | Good | Keep |
| Home | Route chips | Select route | Can overflow | Wrap or scroll |
| Home | Jeep cards | View/select jeep | Good | Keep |
| Home | Locate button | Get location | Clear | Keep |
| Track | Map | View jeep | Good | Keep |
| Track | Stop chips | Select stop | Good | Keep |
| Track | Message button | Open chat | Clear | Keep |
| Track | Report button | Open report | Clear | Keep |
| Favorites | Remove button | Remove favorite | Small target | Increase |
| Alerts | Add alert button | Open modal | Clear | Keep |
| Alerts | Delete alert | Remove alert | Small target | Increase |
| Chat | Send button | Send message | Clear | Keep |
| Chat | Quick replies | Send template | Good | Keep |
| Notifications | Notification item | Open target | Good | Keep |
| Profile | Save button | Update profile | Clear | Keep |
| Profile | Theme toggle | Switch theme | Good | Keep |
| Profile | Language toggle | Switch language | Good | Keep |

## Mobile - Driver

| Screen | Element | Action | Issues | Fix |
| --- | --- | --- | --- | --- |
| Duty | Start/End duty button | Toggle duty | Large, good | Keep |
| Duty | Status buttons | Change status | Good | Keep |
| Duty | Seats stepper | Adjust seats | Good | Keep |
| Duty | GPS start/stop | Toggle GPS | Good | Keep |
| Duty | Sync button | Upload queued | Good | Keep |
| Duty | SOS button | Send SOS | Press-and-hold needed | Add hold |
| Trips | Trip cards | View history | Good | Keep |
| Chat | Send button | Send message | Clear | Keep |
| Chat | Quick replies | Send template | Good | Keep |
| Profile | Same as student | Various | Same | Keep |

## Cross-cutting

| Area | Issue | Fix |
| --- | --- | --- |
| Status colors | Consistent already | Keep |
| Empty states | Some screens lack helpful empty states | Add actionable empty states |
| Error states | Some use generic messages | Improve messaging |
| Loading states | Most have spinners | Add skeletons where needed |
| Offline states | Duty screen has banner | Add to student Home |
| Touch targets | Some buttons < 48dp | Increase to 48dp minimum |
| Accessibility | Missing labels on some icon buttons | Add aria-labels |

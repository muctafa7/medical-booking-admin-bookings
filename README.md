# Medical Booking System - Admin Bookings page

My part of a five-person team project built during the NTI MEAN-stack course (Benha, December 2026).

**This is not the whole project.** The team repository is
[ahmed-59/Medical-Booking-System](https://github.com/ahmed-59/Medical-Booking-System) - that is where the full site lives and where this page runs. This repository holds only the three files I wrote for my part: the page, its stylesheet and its script. My teammates' files are not included here.

## What this page does

The admin view of every booking in the clinic system. The admin can:

- see all bookings in one table (and as cards on a narrow screen), with the patient name, phone, doctor, specialty, date, time and status
- filter by status (`pending`, `confirmed`, `cancelled`, `completed`), by doctor, and by date
- search by patient name or phone number
- clear all filters with one button
- change a booking's status: confirm a pending booking, mark it completed, cancel it, or return a cancelled booking to `pending` / `confirmed`
- every status change that removes a booking from the schedule asks for confirmation first, in a modal that names the patient, the doctor and the appointment time
- the list is empty-aware: a "no bookings match these filters" state instead of an empty table

## Files

| File | What it does |
| --- | --- |
| `pages/admin-bookings.html` | The page: the admin nav bar, the filter bar (status, doctor, date, search), the table, the empty state, and the confirmation modal. |
| `css/admin-bookings.css` | The table and card styling: a status colour stripe on each card, badges, the empty-state icon, and the responsive behaviour under 992px. |
| `js/admin-bookings.js` | The logic: reads the bookings and doctors from the shared storage layer, renders table and cards, applies the filters, and runs the status changes through an allowed-transition map with a confirmation step. |

## How it fits the team project

The page is not standalone. It uses the shared files from the team repository:

- `js/storage.js` - the shared LocalStorage layer (`DB.find`, `DB.all`, `DB.save`, ...) that every page reads and writes through
- `js/seed-data.js` - the demo doctors, specialties and bookings
- `js/layout.js` and `js/theme.js` - the shared navbar/footer and the dark/light theme
- `css/main.css` - the shared styles and CSS variables (`--brand`)
- Bootstrap 5.3 (RTL build), Bootstrap Icons and the Cairo font from CDN

So to run it, open the team repository and use this page there; copying these three files into that structure is enough. The status transition rules live in one place in `admin-bookings.js` (`NEXT_STATUS`), which is also what the other admin pages read to stay consistent.

## Status model

| From | Allowed to |
| --- | --- |
| `pending` | `confirmed`, `completed`, `cancelled` |
| `confirmed` | `completed`, `cancelled`, `pending` |
| `cancelled` | `confirmed`, `pending` |
| `completed` | (final) |

`pending` and `confirmed` are the two states that occupy the doctor's time slot, which is why cancelling one of them asks for confirmation.

## Stack

HTML5, CSS3, Bootstrap 5.3 (RTL), vanilla JavaScript (ES6), the browser's LocalStorage through the team's shared storage layer. No framework, no build step.

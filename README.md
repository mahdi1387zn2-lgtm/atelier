# ATELIER

A small working prototype of a creative-house site. The core assumption: people will browse the work when it is discovered in motion, as scenes and shelves, and that path should lead to a real inquiry.

This is an original house. It does not use NOVY branding, footage, clients, or contact details.

## Run

```powershell
python -m http.server 5173
```

Open [http://localhost:5173](http://localhost:5173).

## What to test

1. Enter through the loading scene and scroll the home film.
2. Open Reels, Videos, or Podcasts from the editorial field.
3. Drag the reels shelf, play a piece, then send an inquiry from Contact.

Inquiries are stored in the browser (`localStorage`) so the form can be tested without a backend.

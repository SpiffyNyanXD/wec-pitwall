-- Normalise entrant names to the form the app and the official entry lists use.
--
-- The 2026 Aston Martin entries were captured as "Aston Martin Thor Team", which
-- breaks any lookup keyed on the exact name and reads as a typo on the page.
UPDATE cars
SET team_name = 'Aston Martin THOR Team'
WHERE team_name ILIKE 'Aston Martin Thor Team';

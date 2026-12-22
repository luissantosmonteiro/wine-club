-- Kata 01, worked example: how many wines of each type?
SELECT coalesce(type, 'unknown') AS type, count(*) AS n
FROM wine
GROUP BY 1
ORDER BY n DESC, type;

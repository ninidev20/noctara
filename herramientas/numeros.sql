-- Los números de Noctara. Se pega en Cloudflare: D1, noctara-cuenta, Console.
SELECT paso, SUM(n) AS total,
	SUM(CASE WHEN aparato = 'telefono' THEN n ELSE 0 END) AS telefono,
	SUM(CASE WHEN dia >= date('now', '-7 days') THEN n ELSE 0 END) AS semana
FROM pasos GROUP BY paso ORDER BY total DESC;

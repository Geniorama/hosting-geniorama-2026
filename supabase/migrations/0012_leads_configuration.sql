-- Hosting Geniorama — plan armado en el configurador (/arma-tu-plan).
-- Guarda lo que pidió el cliente y el precio calculado en el servidor, para que
-- comercial vea exactamente qué armó. Null en leads del asesor de IA.
alter table public.leads add column if not exists configuration jsonb;

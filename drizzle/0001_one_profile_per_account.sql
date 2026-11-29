-- Antes do índice: se uma conta ganhou dois perfis (duas primeiras visitas ao mesmo tempo),
-- fica só o salvo por último.
DELETE FROM "profiles" AS "p" USING "profiles" AS "q" WHERE "p"."user_id" = "q"."user_id" AND ("p"."updated_at", "p"."id") < ("q"."updated_at", "q"."id");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_user_id_unique" ON "profiles" USING btree ("user_id");

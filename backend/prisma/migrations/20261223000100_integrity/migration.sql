-- Database-level guarantees that Prisma's schema language cannot express.

-- 1. A record may only reference rows that belong to its own location.
CREATE FUNCTION enforce_same_location() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE i int := 0; ref uuid; ok boolean;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.location_id IS DISTINCT FROM OLD.location_id THEN
    RAISE EXCEPTION 'location_id of % cannot be changed', TG_TABLE_NAME USING ERRCODE = 'check_violation';
  END IF;
  WHILE i < TG_NARGS LOOP
    ref := (to_jsonb(NEW) ->> TG_ARGV[i])::uuid;
    IF ref IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I WHERE id = $1 AND location_id = $2)', TG_ARGV[i+1])
        INTO ok USING ref, NEW.location_id;
      IF NOT ok THEN
        RAISE EXCEPTION 'cross-location reference: %.%', TG_TABLE_NAME, TG_ARGV[i] USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    i := i + 2;
  END LOOP;
  RETURN NEW;
END $$;

CREATE TRIGGER location_settings_same_location BEFORE INSERT OR UPDATE ON "location_settings" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER user_location_memberships_same_location BEFORE INSERT OR UPDATE ON "user_location_memberships" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER states_same_location BEFORE INSERT OR UPDATE ON "states" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER districts_same_location BEFORE INSERT OR UPDATE ON "districts" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('state_id', 'states');
CREATE TRIGGER blocks_same_location BEFORE INSERT OR UPDATE ON "blocks" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('district_id', 'districts');
CREATE TRIGGER villages_same_location BEFORE INSERT OR UPDATE ON "villages" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('block_id', 'blocks');
CREATE TRIGGER zones_same_location BEFORE INSERT OR UPDATE ON "zones" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER grower_groups_same_location BEFORE INSERT OR UPDATE ON "grower_groups" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('zone_id', 'zones');
CREATE TRIGGER user_geo_assignments_same_location BEFORE INSERT OR UPDATE ON "user_geo_assignments" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('zone_id', 'zones', 'grower_group_id', 'grower_groups', 'village_id', 'villages');
CREATE TRIGGER farmer_assignments_same_location BEFORE INSERT OR UPDATE ON "farmer_assignments" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers');
CREATE TRIGGER farmers_same_location BEFORE INSERT OR UPDATE ON "farmers" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('village_id', 'villages', 'grower_group_id', 'grower_groups');
CREATE TRIGGER households_same_location BEFORE INSERT OR UPDATE ON "households" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers');
CREATE TRIGGER bank_accounts_same_location BEFORE INSERT OR UPDATE ON "bank_accounts" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers');
CREATE TRIGGER farms_same_location BEFORE INSERT OR UPDATE ON "farms" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('village_id', 'villages');
CREATE TRIGGER farm_ownership_same_location BEFORE INSERT OR UPDATE ON "farm_ownership" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farm_id', 'farms', 'farmer_id', 'farmers');
CREATE TRIGGER plots_same_location BEFORE INSERT OR UPDATE ON "plots" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farm_id', 'farms');
CREATE TRIGGER crops_same_location BEFORE INSERT OR UPDATE ON "crops" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER seed_varieties_same_location BEFORE INSERT OR UPDATE ON "seed_varieties" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('crop_id', 'crops');
CREATE TRIGGER crop_seasons_same_location BEFORE INSERT OR UPDATE ON "crop_seasons" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER plot_seasons_same_location BEFORE INSERT OR UPDATE ON "plot_seasons" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_id', 'plots', 'crop_id', 'crops', 'crop_season_id', 'crop_seasons');
CREATE TRIGGER plot_season_seeds_same_location BEFORE INSERT OR UPDATE ON "plot_season_seeds" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_season_id', 'plot_seasons', 'seed_variety_id', 'seed_varieties');
CREATE TRIGGER irrigation_records_same_location BEFORE INSERT OR UPDATE ON "irrigation_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_season_id', 'plot_seasons');
CREATE TRIGGER agricultural_inputs_same_location BEFORE INSERT OR UPDATE ON "agricultural_inputs" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER input_applications_same_location BEFORE INSERT OR UPDATE ON "input_applications" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_season_id', 'plot_seasons', 'agricultural_input_id', 'agricultural_inputs');
CREATE TRIGGER crop_estimates_same_location BEFORE INSERT OR UPDATE ON "crop_estimates" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_season_id', 'plot_seasons');
CREATE TRIGGER production_records_same_location BEFORE INSERT OR UPDATE ON "production_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('plot_season_id', 'plot_seasons');
CREATE TRIGGER field_visits_same_location BEFORE INSERT OR UPDATE ON "field_visits" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers');
CREATE TRIGGER training_sessions_same_location BEFORE INSERT OR UPDATE ON "training_sessions" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('village_id', 'villages');
CREATE TRIGGER training_attendance_same_location BEFORE INSERT OR UPDATE ON "training_attendance" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('training_session_id', 'training_sessions', 'farmer_id', 'farmers');
CREATE TRIGGER certification_records_same_location BEFORE INSERT OR UPDATE ON "certification_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers');
CREATE TRIGGER environmental_records_same_location BEFORE INSERT OR UPDATE ON "environmental_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farm_id', 'farms', 'plot_id', 'plots');
CREATE TRIGGER social_records_same_location BEFORE INSERT OR UPDATE ON "social_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers', 'household_id', 'households');
CREATE TRIGGER economic_records_same_location BEFORE INSERT OR UPDATE ON "economic_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers', 'farm_id', 'farms');
CREATE TRIGGER compliance_records_same_location BEFORE INSERT OR UPDATE ON "compliance_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers', 'farm_id', 'farms');
CREATE TRIGGER attachments_same_location BEFORE INSERT OR UPDATE ON "attachments" FOR EACH ROW EXECUTE FUNCTION enforce_same_location('farmer_id', 'farmers', 'farm_id', 'farms');
CREATE TRIGGER submission_reviews_same_location BEFORE INSERT OR UPDATE ON "submission_reviews" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER record_status_history_same_location BEFORE INSERT OR UPDATE ON "record_status_history" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();
CREATE TRIGGER sync_records_same_location BEFORE INSERT OR UPDATE ON "sync_records" FOR EACH ROW EXECUTE FUNCTION enforce_same_location();

-- 2. Audit and status history are append-only.
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = 'check_violation'; END $$;
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION forbid_change();
CREATE TRIGGER record_status_history_append_only BEFORE UPDATE OR DELETE ON record_status_history FOR EACH ROW EXECUTE FUNCTION forbid_change();

-- 3. Basic measurement sanity.
ALTER TABLE farm_ownership ADD CONSTRAINT farm_ownership_share_range CHECK (share >= 0 AND share <= 100);
ALTER TABLE farms ADD CONSTRAINT farms_total_area_positive CHECK (total_area >= 0);
ALTER TABLE plots ADD CONSTRAINT plots_area_valid CHECK (area >= 0 AND (organic_area IS NULL OR (organic_area >= 0 AND organic_area <= area)));

CREATE TABLE "audit_findings" (
	"id" serial PRIMARY KEY NOT NULL,
	"audit_id" integer NOT NULL,
	"feature_id" text NOT NULL,
	"feature_name" text NOT NULL,
	"sector" text NOT NULL,
	"sector_id" integer NOT NULL,
	"passed" integer NOT NULL,
	"score" integer DEFAULT 0,
	"max_score" integer DEFAULT 100,
	"impact" text DEFAULT 'medium',
	"tier" text DEFAULT 'T1-AUTO',
	"details" text,
	"evidence" text,
	"evidence_source" text DEFAULT 'dom_detection',
	"screenshot_path" text,
	"recommendation" text,
	"detected_tools" jsonb,
	"auto_status" text DEFAULT 'pending',
	"manual_status" text DEFAULT 'pending',
	"requires_human" integer DEFAULT 0,
	"time_to_implement" text DEFAULT 'weeks',
	"time_estimate_hours" integer,
	"cost" text DEFAULT 'medium',
	"cost_estimate_zar" integer,
	"priority_score" integer DEFAULT 5,
	"priority_category" text DEFAULT 'should_do',
	"ai_confidence_score" integer,
	"ai_confidence_reason" text,
	"how_to_fix" text,
	"fix_category" text,
	"reviewer_notes" text,
	"reviewed_by" varchar,
	"reviewed_at" timestamp,
	"reviewer_id" integer,
	"reviewer_name" text,
	"manual_score" integer,
	"manual_override" integer DEFAULT 0,
	"override_reason" text,
	"annotations" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_roadmap_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"audit_id" integer NOT NULL,
	"finding_id" integer,
	"sector_id" integer NOT NULL,
	"sector_name" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"current_state" text,
	"desired_state" text,
	"how_to_fix" text NOT NULL,
	"fix_category" text NOT NULL,
	"tools_needed" jsonb,
	"time_estimate_hours" integer NOT NULL,
	"time_category" text NOT NULL,
	"cost_estimate_zar" integer NOT NULL,
	"cost_category" text NOT NULL,
	"impact_score" integer DEFAULT 5,
	"effort_score" integer DEFAULT 5,
	"priority_rank" integer,
	"implementation_phase" integer DEFAULT 1,
	"client_approved" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audits" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"target_url" text NOT NULL,
	"mode" text DEFAULT 'standard' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"overall_score" integer,
	"grade" text,
	"platform" text,
	"platform_tier" text,
	"platform_version" text,
	"region" text,
	"features_checked" integer,
	"features_passed" integer,
	"issues_critical" integer,
	"issues_warning" integer,
	"sector_scores" jsonb,
	"technologies" jsonb,
	"top_recommendations" jsonb,
	"full_results" jsonb,
	"html_report_path" text,
	"json_report_path" text,
	"error_message" text,
	"triggered_by" varchar,
	"started_at" timestamp,
	"finished_at" timestamp,
	"progress_logs" text[],
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_code_repos" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"audit_id" integer,
	"provider" text DEFAULT 'github' NOT NULL,
	"repo_url" text,
	"repo_owner" text,
	"repo_name" text,
	"branch" text DEFAULT 'main',
	"access_token" text,
	"last_sync_at" timestamp,
	"last_commit_hash" text,
	"is_active" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_code_uploads" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"audit_id" integer,
	"file_name" text NOT NULL,
	"file_size" integer,
	"file_hash" text,
	"storage_path" text,
	"extracted_path" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"file_count" integer DEFAULT 0,
	"total_lines" integer DEFAULT 0,
	"code_type" text,
	"platform" text,
	"uploaded_by" varchar,
	"notes" text,
	"error_message" text,
	"analyzed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar,
	"name" text NOT NULL,
	"company" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"linked_lead_id" integer,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "code_quality_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"audit_id" integer,
	"repo_id" integer,
	"upload_id" integer,
	"scope_type" text NOT NULL,
	"scope_path" text,
	"security_score" integer DEFAULT 100,
	"performance_score" integer DEFAULT 100,
	"accessibility_score" integer DEFAULT 100,
	"maintainability_score" integer DEFAULT 100,
	"best_practices_score" integer DEFAULT 100,
	"overall_score" integer DEFAULT 100,
	"total_issues" integer DEFAULT 0,
	"critical_count" integer DEFAULT 0,
	"high_count" integer DEFAULT 0,
	"medium_count" integer DEFAULT 0,
	"low_count" integer DEFAULT 0,
	"lines_of_code" integer DEFAULT 0,
	"complexity" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "code_review_findings" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"audit_id" integer,
	"repo_id" integer,
	"upload_id" integer,
	"file_path" text NOT NULL,
	"line_start" integer,
	"line_end" integer,
	"code_snippet" text,
	"severity" text NOT NULL,
	"category" text NOT NULL,
	"rule_id" text,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"recommendation" text,
	"fix_example" text,
	"impact_score" integer DEFAULT 0,
	"effort_score" integer DEFAULT 0,
	"status" text DEFAULT 'open',
	"reviewed_by" varchar,
	"reviewed_at" timestamp,
	"review_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "code_scans" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer,
	"url" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"platform" text,
	"platform_confidence" integer,
	"platform_version" text,
	"platform_tier" text,
	"theme_name" text,
	"theme_is_custom" integer DEFAULT 0,
	"theme_framework" text,
	"tech_stack" jsonb,
	"apps_detected" jsonb,
	"code_issues" jsonb,
	"raw_data" jsonb,
	"health_score" integer,
	"total_issues" integer DEFAULT 0,
	"critical_issues" integer DEFAULT 0,
	"high_issues" integer DEFAULT 0,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detection_issue_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"issue_id" integer NOT NULL,
	"actor_id" varchar,
	"from_stage" text,
	"to_stage" text NOT NULL,
	"notes" text,
	"retest_run_id" integer,
	"retest_result" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "detection_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"finding_id" integer,
	"feature_id" text NOT NULL,
	"audit_id" integer,
	"target_url" text,
	"issue_type" text NOT NULL,
	"classification" text,
	"pipeline_stage" text DEFAULT 'flagged',
	"status" text DEFAULT 'flagged' NOT NULL,
	"description" text NOT NULL,
	"expected_result" text,
	"actual_result" text,
	"evidence_url" text,
	"priority" text DEFAULT 'medium',
	"assigned_to" text,
	"detector_reference" text,
	"fix_notes" text,
	"retest_count" integer DEFAULT 0,
	"last_retest_at" timestamp,
	"resolved_at" timestamp,
	"created_by" text,
	"linked_validation_review_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feature_platform_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_id" text NOT NULL,
	"platform" text NOT NULL,
	"tests_run" integer DEFAULT 0,
	"tests_passed" integer DEFAULT 0,
	"pass_rate" integer DEFAULT 0,
	"last_tested_at" timestamp,
	"last_validation_run_id" integer,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feature_review_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_validation_id" integer NOT NULL,
	"actor_id" text,
	"action" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "feature_validation_reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_id" text NOT NULL,
	"sector_id" integer NOT NULL,
	"validation_run_id" integer,
	"reviewer_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"evidence_flags" jsonb,
	"linked_issue_id" integer,
	"is_locked" integer DEFAULT 0 NOT NULL,
	"locked_at" timestamp,
	"locked_by" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "finding_validation_state" (
	"id" serial PRIMARY KEY NOT NULL,
	"finding_id" integer NOT NULL,
	"proof_required" integer DEFAULT 0,
	"screenshot_mode" text DEFAULT 'auto',
	"review_mode" text DEFAULT 'auto',
	"status" text DEFAULT 'pending',
	"iteration_count" integer DEFAULT 0,
	"last_run_at" timestamp,
	"proof_delivered" integer DEFAULT 0,
	"objective" text,
	"expected_result" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "improvement_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"finding_id" integer NOT NULL,
	"objective" text NOT NULL,
	"expected_result" text NOT NULL,
	"status" text DEFAULT 'in_progress',
	"chat_history" jsonb DEFAULT '[]'::jsonb,
	"adjustments" jsonb DEFAULT '[]'::jsonb,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"company" text,
	"phone" text,
	"website_url" text,
	"current_revenue" integer,
	"simulation_snapshot" jsonb,
	"status" text DEFAULT 'new' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "master_features" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_id" text NOT NULL,
	"sector_id" integer NOT NULL,
	"name" text NOT NULL,
	"definition" text,
	"why_it_matters" text,
	"typical_benchmark" jsonb,
	"expected_impact" jsonb,
	"best_tools" jsonb,
	"detection_method" jsonb,
	"tier" text DEFAULT 'T1-AUTO',
	"max_score" integer DEFAULT 10,
	"weight" text DEFAULT 'medium',
	"requires_human_review" integer DEFAULT 0,
	"evidence_required" integer DEFAULT 1,
	"screenshot_required" integer DEFAULT 0,
	"scoring_guidelines" jsonb,
	"manual_review_protocol" jsonb,
	"is_active" integer DEFAULT 1,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "master_features_feature_id_unique" UNIQUE("feature_id")
);
--> statement-breakpoint
CREATE TABLE "master_sectors" (
	"id" serial PRIMARY KEY NOT NULL,
	"sector_id" integer NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"weight" text DEFAULT '1.0',
	"why_critical" text,
	"typical_impact" text,
	"feature_count" integer DEFAULT 0,
	"is_active" integer DEFAULT 1,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "master_sectors_sector_id_unique" UNIQUE("sector_id"),
	CONSTRAINT "master_sectors_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "reviewer_work_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"reviewer_id" integer NOT NULL,
	"audit_id" integer,
	"finding_id" integer,
	"client_id" integer,
	"client_name" text,
	"feature_id" text,
	"feature_name" text,
	"sector_name" text,
	"action_type" text NOT NULL,
	"rate_applied" integer DEFAULT 0,
	"completed_at" timestamp DEFAULT now() NOT NULL,
	"payment_status" text DEFAULT 'pending',
	"payment_date" timestamp,
	"payment_batch_id" text
);
--> statement-breakpoint
CREATE TABLE "reviewers" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"display_name" text NOT NULL,
	"email" text,
	"location" text,
	"rate_per_item" integer DEFAULT 0,
	"is_active" integer DEFAULT 1 NOT NULL,
	"total_items_reviewed" integer DEFAULT 0,
	"total_earnings" integer DEFAULT 0,
	"last_active_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sector_assignments" (
	"id" serial PRIMARY KEY NOT NULL,
	"sector_id" integer NOT NULL,
	"user_id" varchar,
	"permission" text DEFAULT 'owner',
	"is_active" integer DEFAULT 1,
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	"assigned_by" varchar
);
--> statement-breakpoint
CREATE TABLE "sector_signoffs" (
	"id" serial PRIMARY KEY NOT NULL,
	"audit_id" integer NOT NULL,
	"sector_id" integer NOT NULL,
	"owner_id" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"evidence_coverage" integer DEFAULT 0,
	"pass_rate_shopify" integer,
	"pass_rate_magento" integer,
	"pass_rate_woocommerce" integer,
	"pass_rate_bigcommerce" integer,
	"pass_rate_custom" integer,
	"open_issue_count" integer DEFAULT 0,
	"review_notes" text,
	"qa_reviewer_id" text,
	"qa_review_notes" text,
	"submitted_at" timestamp,
	"signed_off_at" timestamp,
	"returned_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sector_validation_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"audit_id" integer NOT NULL,
	"sector_id" integer NOT NULL,
	"sector_name" text NOT NULL,
	"validator_id" varchar,
	"status" text DEFAULT 'not_started' NOT NULL,
	"test_site_id" integer,
	"platform" text,
	"platform_tier" text,
	"total_features" integer DEFAULT 0,
	"features_reviewed" integer DEFAULT 0,
	"features_validated" integer DEFAULT 0,
	"features_flagged" integer DEFAULT 0,
	"features_needs_manual" integer DEFAULT 0,
	"weighting_validated" integer DEFAULT 0,
	"scoring_validated" integer DEFAULT 0,
	"average_ai_confidence" integer,
	"automated_coverage" integer,
	"manual_required" integer,
	"validation_notes" text,
	"issues_found" text,
	"improvement_suggestions" text,
	"signed_off_at" timestamp,
	"signed_off_by" varchar,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_refinements" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_id" text NOT NULL,
	"validation_result_id" integer,
	"refinement_type" text NOT NULL,
	"before_value" text,
	"after_value" text,
	"hypothesis" text,
	"result" text DEFAULT 'pending',
	"notes" text,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_target_sites" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"platform" text DEFAULT 'unknown' NOT NULL,
	"platform_tier" text DEFAULT 'unknown',
	"platform_version" text,
	"region" text DEFAULT 'ZA',
	"requires_auth" integer DEFAULT 0,
	"auth_notes" text,
	"is_active" integer DEFAULT 1,
	"last_tested_at" timestamp,
	"last_pass_rate" integer,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"role" text DEFAULT 'client' NOT NULL,
	"email" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "validation_iterations" (
	"id" serial PRIMARY KEY NOT NULL,
	"finding_id" integer NOT NULL,
	"iteration_number" integer NOT NULL,
	"passed" integer DEFAULT 0,
	"score" integer DEFAULT 0,
	"previous_score" integer DEFAULT 0,
	"evidence" text,
	"screenshot_path" text,
	"details" text,
	"objective" text,
	"expected_result" text,
	"adjustments_made" text,
	"run_duration" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "validation_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"feature_id" text NOT NULL,
	"feature_name" text NOT NULL,
	"sector" text NOT NULL,
	"proof_required" integer DEFAULT 0,
	"screenshot_mode" text DEFAULT 'auto',
	"review_mode" text DEFAULT 'auto',
	"default_objective" text,
	"default_expected_result" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "validation_profiles_feature_id_unique" UNIQUE("feature_id")
);
--> statement-breakpoint
CREATE TABLE "validation_run_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"run_id" integer NOT NULL,
	"site_id" integer,
	"site_name" text,
	"platform" text,
	"feature_id" text NOT NULL,
	"feature_name" text,
	"sector_id" integer,
	"sector_name" text,
	"tier" text,
	"execution_status" text DEFAULT 'pending' NOT NULL,
	"result_status" text DEFAULT 'pending' NOT NULL,
	"evidence_status" text DEFAULT 'pending' NOT NULL,
	"test_passed" integer,
	"score" integer,
	"max_score" integer,
	"screenshot_path" text,
	"evidence_data" jsonb,
	"error_message" text,
	"error_stack" text,
	"execution_time_ms" integer,
	"accuracy_flag" text DEFAULT 'unknown' NOT NULL,
	"iteration_count" integer DEFAULT 0,
	"last_tested_at" timestamp,
	"refinement_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "validation_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"site_id" integer,
	"target_url" text NOT NULL,
	"platform" text,
	"mode" text DEFAULT 'standard',
	"status" text DEFAULT 'pending' NOT NULL,
	"triggered_by" text,
	"total_features" integer DEFAULT 0,
	"features_completed" integer DEFAULT 0,
	"features_successful" integer DEFAULT 0,
	"features_failed" integer DEFAULT 0,
	"features_with_evidence" integer DEFAULT 0,
	"validated_count" integer DEFAULT 0,
	"coverage_percent" integer DEFAULT 0,
	"error_message" text,
	"sector_filter" jsonb,
	"started_at" timestamp,
	"finished_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detection_issue_events" ADD CONSTRAINT "detection_issue_events_issue_id_detection_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."detection_issues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detection_issue_events" ADD CONSTRAINT "detection_issue_events_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewer_work_logs" ADD CONSTRAINT "reviewer_work_logs_reviewer_id_reviewers_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."reviewers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewers" ADD CONSTRAINT "reviewers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sector_assignments" ADD CONSTRAINT "sector_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sector_assignments" ADD CONSTRAINT "sector_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sector_validation_sessions" ADD CONSTRAINT "sector_validation_sessions_validator_id_users_id_fk" FOREIGN KEY ("validator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
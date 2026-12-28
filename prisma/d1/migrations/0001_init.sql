-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "email_verified_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "login_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "used_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "login_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "account_api_keys" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'default',
    "key" TEXT NOT NULL,
    "last_used_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "account_api_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "docs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "seo_slug" TEXT,
    "title" TEXT,
    "content" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'public',
    "status" TEXT NOT NULL DEFAULT 'open',
    "magic_token" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "share_token" TEXT,
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "expected_reviews" INTEGER,
    "review_deadline" DATETIME,
    "meta" JSONB,
    "user_id" TEXT,
    "comment_notified_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "docs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "doc_versions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doc_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "version_note" TEXT,
    "version_number" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "doc_versions_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "comments" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doc_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "author" TEXT NOT NULL DEFAULT 'anonymous',
    "anchor_type" TEXT,
    "anchor_ref" INTEGER,
    "anchor_text" TEXT,
    "doc_version" INTEGER,
    "author_type" TEXT NOT NULL DEFAULT 'human',
    "status" TEXT NOT NULL DEFAULT 'open',
    "cross_ref_slug" TEXT,
    "cross_ref_line" INTEGER,
    "parent_id" TEXT,
    "identifier" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "comments_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "comments" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "comment_subscriptions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "comment_id" TEXT NOT NULL,
    "doc_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "confirm_token" TEXT NOT NULL,
    "unsub_token" TEXT NOT NULL,
    "confirmed_at" DATETIME,
    "last_notified_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "comment_subscriptions_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "comments" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reactions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doc_id" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reactions_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "doc_id" TEXT NOT NULL,
    "reviewer_name" TEXT NOT NULL DEFAULT 'anonymous',
    "reviewer_type" TEXT NOT NULL DEFAULT 'human',
    "identifier" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reviews_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "collections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "magic_token" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "user_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "collections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "collection_docs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "collection_id" TEXT NOT NULL,
    "doc_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "collection_docs_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "collection_docs_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "login_tokens_token_key" ON "login_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "account_api_keys_key_key" ON "account_api_keys"("key");

-- CreateIndex
CREATE UNIQUE INDEX "docs_slug_key" ON "docs"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "docs_seo_slug_key" ON "docs"("seo_slug");

-- CreateIndex
CREATE UNIQUE INDEX "docs_share_token_key" ON "docs"("share_token");

-- CreateIndex
CREATE INDEX "docs_user_id_updated_at_idx" ON "docs"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "docs_visibility_created_at_idx" ON "docs"("visibility", "created_at");

-- CreateIndex
CREATE INDEX "doc_versions_doc_id_version_number_idx" ON "doc_versions"("doc_id", "version_number");

-- CreateIndex
CREATE INDEX "comments_doc_id_created_at_idx" ON "comments"("doc_id", "created_at");

-- CreateIndex
CREATE INDEX "comments_doc_id_status_idx" ON "comments"("doc_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "comment_subscriptions_confirm_token_key" ON "comment_subscriptions"("confirm_token");

-- CreateIndex
CREATE UNIQUE INDEX "comment_subscriptions_unsub_token_key" ON "comment_subscriptions"("unsub_token");

-- CreateIndex
CREATE INDEX "comment_subscriptions_comment_id_idx" ON "comment_subscriptions"("comment_id");

-- CreateIndex
CREATE INDEX "comment_subscriptions_email_idx" ON "comment_subscriptions"("email");

-- CreateIndex
CREATE UNIQUE INDEX "reactions_doc_id_emoji_identifier_key" ON "reactions"("doc_id", "emoji", "identifier");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_doc_id_identifier_key" ON "reviews"("doc_id", "identifier");

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "collection_docs_collection_id_doc_id_key" ON "collection_docs"("collection_id", "doc_id");


-- Partial unique index: at most one *unconfirmed* subscription per (doc, email).
-- Prisma can't express it, so keep it by hand (see the Postgres migration
-- 20260709085756_harden_comment_subscriptions for why it exists).
CREATE UNIQUE INDEX "comment_subscriptions_pending_doc_email_key"
  ON "comment_subscriptions" ("doc_id", "email")
  WHERE "confirmed_at" IS NULL;

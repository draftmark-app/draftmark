-- CreateTable
CREATE TABLE "doc_renders" (
    "id" TEXT NOT NULL,
    "doc_id" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doc_renders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "doc_renders_doc_id_key" ON "doc_renders"("doc_id");

-- AddForeignKey
ALTER TABLE "doc_renders" ADD CONSTRAINT "doc_renders_doc_id_fkey" FOREIGN KEY ("doc_id") REFERENCES "docs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

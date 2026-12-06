-- Add persisted priority for admit-card generation queues.
ALTER TABLE "AdmitCard"
ADD COLUMN "generationPriority" TEXT NOT NULL DEFAULT 'BULK';

-- CreateEnum
CREATE TYPE "AppearanceRole" AS ENUM ('HOST', 'GUEST', 'CO_HOST');

-- CreateTable
CREATE TABLE "Person" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "bio" TEXT,
    "podchaserCreatorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Show" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "rssUrl" TEXT,
    "podchaserPodcastId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Show_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Appearance" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "showId" TEXT NOT NULL,
    "role" "AppearanceRole" NOT NULL,
    "episodeTitle" TEXT,
    "episodeUrl" TEXT,
    "airDate" TIMESTAMP(3),
    "podchaserCreditId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Appearance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Person_slug_key" ON "Person"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Person_podchaserCreatorId_key" ON "Person"("podchaserCreatorId");

-- CreateIndex
CREATE UNIQUE INDEX "Show_slug_key" ON "Show"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Show_podchaserPodcastId_key" ON "Show"("podchaserPodcastId");

-- CreateIndex
CREATE UNIQUE INDEX "Appearance_podchaserCreditId_key" ON "Appearance"("podchaserCreditId");

-- CreateIndex
CREATE INDEX "Appearance_personId_idx" ON "Appearance"("personId");

-- CreateIndex
CREATE INDEX "Appearance_showId_idx" ON "Appearance"("showId");

-- AddForeignKey
ALTER TABLE "Appearance" ADD CONSTRAINT "Appearance_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Appearance" ADD CONSTRAINT "Appearance_showId_fkey" FOREIGN KEY ("showId") REFERENCES "Show"("id") ON DELETE CASCADE ON UPDATE CASCADE;

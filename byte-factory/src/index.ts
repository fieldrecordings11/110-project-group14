/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import './index.css';
import { ScreenManager } from './app/ScreenManager';
import { ROADMAP_ENTRIES, getEntryLevel, toRoadmapLevels } from './app/roadmapEntries';
import { sequencingLevel } from './levels/sequencing';
import { HangmanMinigame } from './hangman/HangmanMinigame';
import { getLesson } from './lessons';
import { LevelScreen } from './screens/level/LevelScreen';
import { LevelPreviewScreen } from './screens/preview/LevelPreviewScreen';
import { MenuScreenController } from './screens/menu/MenuScreenController';
import { RoadmapScreen } from './screens/RoadmapScreen';
import { loadRoadmapProgress, saveRoadmapProgress } from './screens/roadmap-progress';
import { TriviaMinigame } from './trivia/trivia';
import { MainGameTutorial, shouldShowMainGameTutorial } from './tutorial/MainGameTutorial';

// The roadmap opens coding lessons and levels. Hangman opens separately from the main menu.
const root = document.getElementById('app');
if (!root) {
  throw new Error(`div with id 'app' not found`);
}

const app = new ScreenManager(root);
const hangman = new HangmanMinigame();
const trivia = new TriviaMinigame();
const tutorial = new MainGameTutorial();
let completedIds = loadRoadmapProgress();

const markComplete = (id: string) => {
  if (completedIds.indexOf(id) !== -1) return;
  completedIds = [...completedIds, id];
  saveRoadmapProgress(completedIds);
};

const openHangmanFromMenu = () => {
  hangman.open(sequencingLevel.id, () => showMenu());
};

const openTriviaFromMenu = () => trivia.open();

// Main Game opens the roadmap with the level-screen tutorial popped up on top of it.
const startMainGame = () => {
  showRoadmap();
  if (shouldShowMainGameTutorial()) tutorial.open();
};

const showMenu = () =>
  app.show(new MenuScreenController(startMainGame, openHangmanFromMenu, openTriviaFromMenu));

const showRoadmap = () =>
  app.show(
    new RoadmapScreen({
      levels: toRoadmapLevels(ROADMAP_ENTRIES, completedIds),
      onSelectLevel: openEntry,
      onBack: showMenu,
    }),
  );

const openEntry = (id: string) => {
  const entry = ROADMAP_ENTRIES.find((e) => e.id === id);
  if (!entry) return;

  const currentIndex = ROADMAP_ENTRIES.findIndex((stop) => stop.id === id);
  const nextEntry = ROADMAP_ENTRIES[currentIndex + 1];

  let onContinue: (() => void) | undefined;

  if (nextEntry) {
    onContinue = () => {
      openEntry(nextEntry.id);
    };
  }
  const level = getEntryLevel(entry.levelId);
  const startLevel = () =>
    app.show(
      new LevelScreen({
        level,
        onComplete: () => markComplete(entry.id),
        onExit: showRoadmap,
        onContinue: onContinue
      }),
    );

  // Show the level's lesson first, if it has one.
  const lesson = getLesson(level.id);
  if (lesson && lesson.pages.length > 0) {
    app.show(
      new LevelPreviewScreen({
        level,
        levelNumber: currentIndex + 1,
        lesson,
        onStart: startLevel,
        onBack: showRoadmap,
      }),
    );
  } else {
    startLevel();
  }

};

showMenu();

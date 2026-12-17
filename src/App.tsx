import React, { useEffect, useState } from 'react';
import type { AppMode, LessonData } from './types/lesson';
import { FRIENDS_HALLOWEEN_PRESET } from './data/friendsHalloweenPreset';
import {
  loadLessonFromStorage,
  saveLessonToStorage,
} from './utils/lessonStorage';
import { parseSharedClassroomFromUrl } from './utils/shareLink';
import { TopNav } from './components/layout/TopNav';
import { ClassroomMode } from './components/classroom/ClassroomMode';
import { StudioMode } from './components/studio/StudioMode';

export const App: React.FC = () => {
  const [sharedInit] = useState(() => parseSharedClassroomFromUrl());
  const [isStudentLinkMode] = useState<boolean>(() =>
    Boolean(sharedInit?.isSharedClassroomOnly)
  );
  const [mode, setMode] = useState<AppMode>('classroom');
  const [lesson, setLesson] = useState<LessonData>(() =>
    sharedInit ? sharedInit.lesson : loadLessonFromStorage()
  );

  // Only persist teacher edits to localStorage (avoid clobbering teacher draft when opening a shared link)
  useEffect(() => {
    if (!isStudentLinkMode) {
      saveLessonToStorage(lesson);
    }
  }, [lesson, isStudentLinkMode]);

  const handleResetPreset = () => {
    setLesson({
      ...FRIENDS_HALLOWEEN_PRESET,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <TopNav
        mode={mode}
        lessonTitle={lesson.title}
        isStudentLinkMode={isStudentLinkMode}
        onChangeMode={setMode}
      />

      <main className="flex-1">
        {(isStudentLinkMode || mode === 'classroom') && (
          <ClassroomMode lesson={lesson} />
        )}
        {!isStudentLinkMode && mode === 'studio' && (
          <StudioMode
            lesson={lesson}
            onUpdateLesson={setLesson}
            onResetPreset={handleResetPreset}
          />
        )}
      </main>
    </div>
  );
};

export default App;

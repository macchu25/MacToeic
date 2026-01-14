import { Suspense } from 'react';
import PracticeClient from './PracticeClient';

export default function PracticePage() {
  return (
    <Suspense fallback={<div>Đang tải luyện tập...</div>}>
      <PracticeClient />
    </Suspense>
  );
}

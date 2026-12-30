import React from 'react';
import { Composition } from 'remotion';
import { KalaIntroVideo } from './KalaIntroVideo';
import { FPS, TOTAL_FRAMES } from './beats';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="KalaIntro"
      component={KalaIntroVideo}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
    />
  );
};

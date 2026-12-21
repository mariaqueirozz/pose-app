import { useEffect, useMemo, useState } from 'react';
import { Canvas, Picture } from '@shopify/react-native-skia';

import { createStampPreview } from '../camera/dateStamp';

// Mostra a data e a hora por cima do visor
export default function DateStampPreview({
  width,
  height,
  angle,
  color,
  style,
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(timer);
  }, []);

  const picture = useMemo(
    () => createStampPreview(width, height, angle, now, color),
    [width, height, angle, now, color]
  );

  return (
    <Canvas style={[{ width, height }, style]} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}
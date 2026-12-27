import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type Svg from 'react-native-svg';
import { WaqiaArt } from './WaqiaArt';

/** The side of an image, in pixels: sharp in a full HD video, also when shown closer. */
const SIDE = 1400;

function One({ art, onImage }: { art: string; onImage: Props['onImage'] }) {
  const svg = useRef<Svg>(null);
  const tell = useRef(onImage);
  tell.current = onImage;
  useEffect(() => {
    let on = true;
    svg.current?.toDataURL(png => on && tell.current(art, png), {
      width: SIDE,
      height: SIDE,
    });
    return () => {
      on = false;
    };
  }, [art]);
  return <WaqiaArt art={art} size={8} radius={0} svgRef={svg} />;
}

type Props = {
  arts: string[];
  /** An image is ready: a PNG, as base64. */
  onImage: (art: string, png: string) => void;
};

/**
 * Makes images of the app's drawings, for a video. Android draws only what is on the screen, so
 * they are there, very small; put this first in a page, and the rest of the page covers it.
 */
export function ArtImages({ arts, onImage }: Props) {
  return (
    <View style={styles.corner} pointerEvents="none">
      {arts.map(a => (
        <One key={a} art={a} onImage={onImage} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', top: 0, left: 0, flexDirection: 'row' },
});

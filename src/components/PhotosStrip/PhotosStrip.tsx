import { useRef } from "react";
import { PHOTOS_DATA } from "../../data/photos";
import { useNear } from "../../hooks/useNear";
import { cx } from "../../lib/cx";
import { placeholderOnError } from "../../lib/image";
import { Icon } from "../Icon/Icon";
import { SectionBand, sectionColours } from "../SectionBand/SectionBand";
import styles from "./PhotosStrip.module.css";

export function PhotosStrip() {
  const strip = useRef<HTMLDivElement>(null);
  // All at once and a couple of screens early, so none slide into view blank.
  const near = useNear(strip, "200% 0px");
  const featured = PHOTOS_DATA.featured;
  // Duplicate so the marquee can loop seamlessly (translateX -50%).
  const photos = [...featured, ...featured];

  return (
    <section id="photos" className={cx("joint", styles.photos)} style={sectionColours("photos")}>
      <SectionBand id="photos" />

      <div ref={strip} className={styles.scrollWrapper}>
        <div className={styles.scrollTrack}>
          {photos.map((photo, i) => (
            <div className={styles.photoItem} key={`${photo.id}-${i}`}>
              <img
                loading={near ? "eager" : "lazy"}
                decoding="async"
                width={photo.width}
                height={photo.height}
                src={encodeURI(photo.image)}
                alt={photo.alt}
                onError={placeholderOnError(photo.title, "300x200")}
              />
              <div className={styles.overlay}>
                <span>{photo.title}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.about}>
        <p>
          I do freelance photography as well as hobbyist street photography, including live music and
          abstract. DM <a href="https://www.instagram.com/dexo.photos/" target="_blank" rel="noopener noreferrer">@dexo.photos</a> on
          Instagram for bookings.
        </p>
        <a className={cx(styles.site, "wonk")} href="https://photos.dexo.games/">
          photos.dexo.games
          <Icon name="arrow-right" />
        </a>
      </div>
    </section>
  );
}

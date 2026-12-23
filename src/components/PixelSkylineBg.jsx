import sky from '../assets/skyline/sky.png'
import sun from '../assets/skyline/sun.png'
import cloud1 from '../assets/skyline/cloud1.png'
import cloud2 from '../assets/skyline/cloud2.png'
import cloud3 from '../assets/skyline/cloud3.png'
import cloud4 from '../assets/skyline/cloud4.png'
import buildingbackground from '../assets/skyline/buildingbackground.png'
import wallstreet from '../assets/skyline/wallstreet.png'

const layers = [
  { name: 'sky', image: sky },
  { name: 'sun', image: sun },
  { name: 'cloud cloud-one', image: cloud1 },
  { name: 'cloud cloud-two', image: cloud2 },
  { name: 'buildingbackground', image: buildingbackground },
  { name: 'cloud cloud-three', image: cloud3 },
  { name: 'wallstreet', image: wallstreet },
  { name: 'cloud cloud-four', image: cloud4 },
]

export default function PixelSkylineBg({ isEntering = false }) {
  return (
    <div className="pixel-skyline-bg" aria-hidden="true">
      <div className={`skyline-camera${isEntering ? ' is-entering' : ''}`}>
        {layers.map(({ name, image }) => (
          <div className={`pixel-skyline-layer ${name}`} key={name}>
            <div className="skyline-pan-layer">
              <div className="skyline-scale-layer">
                <img src={image} alt="" draggable="false" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

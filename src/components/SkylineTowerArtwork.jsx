import sky from '../assets/skyline/sky.png'
import buildingBackground from '../assets/skyline/buildingbackground.png'
import wallstreet from '../assets/skyline/wallstreet.png'

export default function SkylineTowerArtwork({ className = '' }) {
  return (
    <div className={`skyline-tower-artwork ${className}`} aria-hidden="true">
      <img className="skyline-tower-layer skyline-tower-sky" src={sky} alt="" draggable="false" />
      <img className="skyline-tower-layer skyline-tower-background" src={buildingBackground} alt="" draggable="false" />
      <img className="skyline-tower-layer skyline-tower-building" src={wallstreet} alt="" draggable="false" />
    </div>
  )
}

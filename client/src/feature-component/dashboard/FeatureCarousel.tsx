import React from 'react'
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel'
import Segmented from '@/components/app/Segmented'

export interface FeatureSlide {
  key: string
  label: string
  /** A dot on the tab flags something that needs the user. */
  attention?: boolean
  node: React.ReactNode
}

/**
 * Phone view of the three tracker cards: same size, one swipe or tap apart.
 * The dot on a tab lets a card that's off screen still ask for attention.
 */
const FeatureCarousel: React.FC<{ slides: FeatureSlide[] }> = ({ slides }) => {
  const [api, setApi] = React.useState<CarouselApi>()
  const [selected, setSelected] = React.useState(0)

  React.useEffect(() => {
    if (!api) return
    const onSelect = () => setSelected(api.selectedScrollSnap())
    onSelect()
    api.on('select', onSelect)
    api.on('reInit', onSelect)
    return () => {
      api.off('select', onSelect)
      api.off('reInit', onSelect)
    }
  }, [api])

  return (
    <div>
      <Segmented
        label="Trackers"
        className="mb-3 bg-grey-x200/70"
        options={slides.map((s) => ({ value: s.key, label: s.label, dot: s.attention }))}
        value={slides[selected]?.key ?? slides[0].key}
        onChange={(key) => api?.scrollTo(slides.findIndex((s) => s.key === key))}
      />
      <Carousel setApi={setApi} opts={{ align: 'start' }}>
        {/* Stretched to the tallest card, so the page never jumps on a swipe */}
        <CarouselContent className="items-stretch">
          {slides.map((s) => <CarouselItem key={s.key}>{s.node}</CarouselItem>)}
        </CarouselContent>
      </Carousel>
    </div>
  )
}

export default FeatureCarousel

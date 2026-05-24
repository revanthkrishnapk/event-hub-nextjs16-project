import EventCard from '@/components/EventCard'
import ExploreBtn from '@/components/ExploreBtn'
import { events } from '@/lib/constants'
import React from 'react'

const Page = () => {
  return (
    <main>
    <section id="home">
      <h1 className='text-center'>
        The Hub for Every Dev <br /> Event You Can&apos;t Miss
      </h1>
      <p className='subheading'>Hackathons, Meetups, and Conferences,All in one Place</p>
      <ExploreBtn />

      <div id="events" className='mt-20 space-y-6'>
        <h3>Featured Events</h3>
        <ul className='events'>
          {events.map((event) => (
            <li key={event.title}>
              <EventCard {...event}/>
            </li>
          ))}

          
        </ul>
      </div>
    </section>
    </main>
  )
}

export default Page

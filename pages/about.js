import React from 'react'
import Link from 'next/link';

import { SiteMeta } from '../components';

export default function about() {
  return (
    <div>
    <SiteMeta title="nobody ~ about" path="/about" />

    <div className="about-container">
      <h1>about</h1>
        <div className='about-content'>
          <p>nobody lets you create products from a curated group of NFT collections using assets in your web3 wallet. you own your NFTs, now you can do something with them.</p>

          <p>nobody also sells original gear and pieces featuring assets from nobody's vault. NFTs can be expensive, nobody gives customers a different way to support these projects. offerings from each collection will be rotated periodically based on nobody's holdings.</p>

          <p>nobody uses 20% of profits from sales to sweep the floor of each respective collection. nobody does so once this profit allocation reaches the floor price.</p>

          <p>nobody limits the amount of products sold daily. currently 25 orders are accepted per day. the store reopens every day at 11AM EST.</p>

          <p>nobody offers a 10% collection discount for each month's best selling collection. this sale lasts 24 hours, the sale date is announced on <a className='twitter-about' href="https://twitter.com/nobody_clothing">twitter</a>.</p>

          <p>nobody only ships to US addresses for now. dm us for international orders.</p>

          <p>nobody accepts payments through Stripe. dm us for crypto/other payment options.</p>

          <h2>♡ nobody loves you ♡</h2>
          <h3>
          <Link href="/" data-sound="click3">
          go home
          </Link>

          </h3>

        </div>


    </div>



    </div>

  )
}

import type { HomeCopy } from './homeCopy'

/** Decorative CSS 3D phone showing the project portal; exposed to assistive tech as one image. */
export function Phone3D({ c, alt }: { c: HomeCopy['portal']['phone']; alt: string }) {
  return (
    <div role="img" aria-label={alt} className="hm-phone-stage">
      <div aria-hidden="true" className="bob p3 hm-phone-wrap">
        <div className="phone p3 hm-phone">
          <div className="f hm-phone-front">
            <div className="hm-screen">
              <div className="hm-notch">
                <span />
              </div>
              <div className="hm-screen-head">
                <b>{c.title}</b>
                <span className="hm-avatar">MN</span>
              </div>
              <div className="hm-tile">
                <div className="hm-row">
                  <b>{c.project}</b>
                  <span className="hm-tag">{c.stage}</span>
                </div>
                <div className="hm-progress">
                  <span />
                </div>
                <div className="hm-row hm-small">
                  <span>{c.loop}</span>
                  <b>75%</b>
                </div>
              </div>
              <div className="hm-tile warn">
                <b>{c.cr}</b>
                <div>{c.crSub}</div>
              </div>
              <div className="hm-tile hm-row">
                <div>
                  <b>{c.deposit}</b>
                  <div className="hm-small">{c.depositSub}</div>
                </div>
                <b className="hm-paid">{c.paid}</b>
              </div>
              <div className="hm-tile hm-row">
                <div>
                  <b>{c.balance}</b>
                  <div className="hm-small">{c.balanceSub}</div>
                </div>
                <b>{c.held}</b>
              </div>
              <div className="hm-screen-btn">{c.msg}</div>
            </div>
          </div>
          <div className="f hm-phone-back" />
          <div className="f hm-edge side" />
          <div className="f hm-edge side other" />
          <div className="f hm-edge cap" />
          <div className="f hm-edge cap other" />
        </div>
      </div>
      {/* Outside the rotating phone, so the 3D depth can never put it in front of the chip text. */}
      <div aria-hidden="true" className="hm-float a">
        <div className="orivo-mono">{c.loopChip}</div>
        <div>{c.loopChipSub}</div>
      </div>
      <div aria-hidden="true" className="hm-float b">
        <div>{c.quote}</div>
        <strong>{c.quoteValue}</strong>
      </div>
      <div aria-hidden="true" className="hm-float c">
        <strong>{c.deployed}</strong>
        <div>{c.deployedSub}</div>
      </div>
    </div>
  )
}

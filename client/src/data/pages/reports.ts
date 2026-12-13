export interface MonthRow {
  m: string
  orders: number
  gross: number
  disc: number
  ret: number
  net: number
  cogs: number
  gp: number
  ship: number
  fees: number
  mk: number
  contrib: number
  ly: number
}

export const M: MonthRow[] = [{"m":"Jul","orders":2402,"gross":102593,"disc":6258,"ret":2154,"net":94180,"cogs":30891,"gp":63289,"ship":7911,"fees":2731,"mk":9100,"contrib":43547,"ly":78300},{"m":"Aug","orders":2525,"gross":108069,"disc":6268,"ret":2161,"net":99640,"cogs":32483,"gp":67157,"ship":8370,"fees":2890,"mk":9700,"contrib":46198,"ly":80950},{"m":"Sep","orders":2671,"gross":116204,"disc":7437,"ret":2556,"net":106210,"cogs":35156,"gp":71054,"ship":8922,"fees":3080,"mk":11400,"contrib":47653,"ly":86400},{"m":"Oct","orders":3229,"gross":142513,"disc":10118,"ret":3135,"net":129259,"cogs":43302,"gp":85957,"ship":10858,"fees":3749,"mk":15800,"contrib":55551,"ly":101700},{"m":"Nov","orders":4649,"gross":222928,"disc":31656,"ret":5796,"net":185476,"cogs":71965,"gp":113511,"ship":15580,"fees":5379,"mk":29600,"contrib":62953,"ly":152800},{"m":"Dec","orders":1894,"gross":86766,"disc":7202,"ret":1822,"net":77742,"cogs":27365,"gp":50377,"ship":6530,"fees":2255,"mk":12420,"contrib":29172,"ly":168900}]

/** Tuple: [0 name, 1 description, 2 schedule, 3 sent to, 4 last run, 5 format] */
export const SAVED: [string, string, string, string, string, string][] = [["Weekly trading summary","Sales, orders, top products and stock alerts","Mondays 08:00","You, Sam (ops)","7 Dec, 08:00","PDF"],["Stock reorder forecast","Weeks of cover and suggested reorder quantities","Daily 06:00","You, workshop","13 Dec, 06:00","CSV"],["Holiday campaign returns","Spend and return on spend by campaign","On demand","You","11 Dec, 17:42","Sheet"],["Monthly P&L","The table above, with cost detail","1st of the month","You, Dana (accountant)","1 Dec, 07:00","CSV"],["Sales tax by state","Taxable sales and tax collected per state","Quarterly","Dana (accountant)","1 Oct, 07:00","CSV"],["Customer cohorts","Repeat rate by first-order month","1st of the month","You","1 Dec, 07:00","Sheet"]]

export const PROJ = 204600
export const WHY: Record<string, string> = {
  "Jul": "A quiet summer month, still 20% up on last year because the new candle range launched in June.",
  "Aug": "Up 23% on last year. The mug restock in mid-August sold out in nine days.",
  "Sep": "The first cold snap on 22 September started throw season two weeks earlier than last year.",
  "Oct": "Up 27%. The welcome flow added on 1 October raised month-1 repeat orders to 13.6%.",
  "Nov": "The best month ever, but Black Friday's 25% discount pulled gross margin down to 61.2%.",
  "Dec": "Twelve days in, December is at 46% of last year's full month. At the current pace it finishes near $204.6k, 21% up, though sales usually slow after the 22 Dec delivery cut-off."
}

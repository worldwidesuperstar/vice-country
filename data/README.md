# sources

## alcohol
https://ourworldindata.org/grapher/total-alcohol-consumption-per-capita-litres-of-pure-alcohol
- Each country is broken down by year, starting from 2000 to 2020. 
- Each year has "alcohol consumption", which is the average of liters of pure alcohol per person
- For example, in 2020, the US had an average of 9.9 liters of pur alcohol per person, which is equivalent to roughly 588 standard drinks 
- Subjects are those 15+ in each respective country

## smoking
https://ourworldindata.org/grapher/share-of-adults-who-smoke
- Each country is broken down by year, with the date range being from 2000 to 2024. However, the only years with data are:
2000, 2005, 2007, 2010, 2015, 2020, 2022, 2023, and 2024. 
- Each year has "share of adults who smoke or use tabacco" which is a percentage of those who / total possible population
- The total possible population are humans 15+

## gambling
https://www.statista.com/outlook/amo/gambling/worldwide/#revenue
- Gambling is split up into Sports Betting, Casinos & casino games, Lottery & bingo per country.
- By decision, we will use the maximum out of these three values; the statista visuals have some sort of "combined metric" that takes overlap into account, but no such column exists in the dataset, so to be safe, we use the maximum of these three gambling categories; semantically, something like 50% Sports Betting would mean "at least 50% user penetration" which is safer than making up a combined statistic.

## example processed schema

| Country (ID or name) | Earliest alcohol year | Alcohol in earliest year | Alcohol in 2020 | Earliest smoking year | Smoking in earliest year | Smoking in 2020 | Earliest gambling year | Gambling in earliest year | Gambling in 2020 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| USA | 2000 | | | 2000 | | | 2017 | | |
| South Sudan | 2011 | | | 2014 | | | 2017 | | |


## world geojson
https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson

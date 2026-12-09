export function getCountryInfo(properties) {
  return {
    code: properties.ISO_A3 === '-99' ? properties.ADM0_A3 : properties.ISO_A3,
    name: properties.NAME_EN || properties.NAME,
    flagCode: [properties.ISO_A2, properties.ISO_A2_EH].find(code => /^[A-Z]{2}$/.test(code))?.toLowerCase(),
  }
}

import { validate as uuidValidate, v4 as uuidv4 } from 'uuid'

class UuidHandler {
  static isValid (value) {
    if (typeof value !== 'string') return false
    return uuidValidate(value)
  }

  static generate () {
    return uuidv4()
  }
}

export default UuidHandler

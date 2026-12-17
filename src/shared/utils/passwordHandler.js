import bcrypt from 'bcrypt'

const DEFAULT_SALT_ROUNDS = 10

class PasswordHandler {
  static async hash (plainPassword, saltRounds = DEFAULT_SALT_ROUNDS) {
    if (!plainPassword || typeof plainPassword !== 'string') {
      throw new Error('Password inválido para encriptar')
    }
    return bcrypt.hash(plainPassword, saltRounds)
  }

  static async compare (plainPassword, hashedPassword) {
    if (!plainPassword || !hashedPassword) {
      return false
    }
    return bcrypt.compare(plainPassword, hashedPassword)
  }
}

export default PasswordHandler

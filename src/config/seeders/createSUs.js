import { User } from '../database.js'
import env from '../envConfig.js'
import PasswordHandler from '../../shared/utils/passwordHandler.js'

const userInits = async (email, password, nickname, img) => {
  const hashedPassword = await PasswordHandler.hash(password)

  try {
    const newUser = await User.create({
      email,
      password: hashedPassword,
      nickname,
      given_name: null,
      picture: img || undefined,
      sub: null,
      role: 0,
      enable: true,
      deleteAt: false
    })

    return { isCreate: true, user: newUser }
  } catch (error) {
    console.error('Error al crear usuario:', error)
    return { isCreate: false, error }
  }
}

const usGenerate = async () => {
  try {
    const { User: envUser, Pass: envPass, Image: envImg } = env
    if (!envUser || !envPass) {
      console.error('Faltan las variables de entorno USER o PASS.')
      return
    }

    const emails = envUser.split(',').map((e) => e.trim()).filter(Boolean)
    const passwords = envPass.split(',').map((p) => p.trim()).filter(Boolean)

    if (emails.length !== passwords.length) {
      console.error('La cantidad de emails y contraseñas no coincide.')
      return
    }

    for (let i = 0; i < emails.length; i++) {
      const email = emails[i]
      const password = passwords[i]
      const nickname = email.split('@')[0]
      const result = await userInits(email, password, nickname, envImg)

      if (result.isCreate) {
        console.log(`Usuario creado con éxito: ${result.user.email}`)
      } else {
        console.log(`Error al crear usuario: ${result.error.message}`)
      }
    }
  } catch (error) {
    console.error('Error en usGenerate:', error)
  }
}

const appUserTable = async () => {
  const existUsers = await User.findAll()
  if (existUsers.length === 0) {
    await usGenerate()
    console.log('Users created!')
  } else {
    console.log('The users already exists!!.')
  }
}

export {
  appUserTable
}

export default appUserTable

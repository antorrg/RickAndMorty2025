import env from '../../config/envConfig.js'
import eh from '../../shared/utils/errorHandler.js'
import PasswordHandler from '../../shared/utils/passwordHandler.js'
import Auth from '../../shared/auth/Auth.js'
import { buildUsersPagination } from './users.mapper.js'

class UsersService {
  constructor (usersRepository, emailService) {
    this.usersRepository = usersRepository
    this.emailService = emailService
  }

  async registerOrLoginWithAuth0 ({ email, nickname = '', given_name: givenName = '', picture = null, sub }) {
    const existingUser = await this.usersRepository.findActiveByEmail(email)

    if (existingUser) {
      if (existingUser.sub === '' && sub) {
        eh.throwError('Ya hay un usuario registrado con este email', 400)
      }
      if (existingUser.enable === false) {
        eh.throwError('Usuario bloqueado', 403)
      }
      if (existingUser.sub) {
        if (existingUser.sub === sub) {
          const token = Auth.generateToken(existingUser)
          return {
            result: { isCreate: false, user: this.usersRepository.toPublic(existingUser) },
            token
          }
        }
        eh.throwError('Los subs no coinciden', 400)
      }
      eh.throwError('Ya hay un usuario registrado con este email', 400)
    }

    const [newUser, isCreate] = await this.usersRepository.findOrCreateActive(email, {
      email,
      password: null,
      nickname,
      given_name: givenName,
      picture,
      sub
    })

    await this.emailService.sendWelcomeEmail(newUser.email)
    const token = Auth.generateToken(newUser)
    return {
      result: { isCreate, user: this.usersRepository.toPublic(newUser) },
      token
    }
  }

  async registerWithPassword ({ email, password }) {
    const existingUser = await this.usersRepository.findActiveByEmail(email)
    if (existingUser) {
      eh.throwError('El usuario ya tiene cuenta', 409)
    }

    const hashedPassword = await PasswordHandler.hash(password)
    const newUser = await this.usersRepository.create({
      email,
      password: hashedPassword,
      nickname: '',
      given_name: '',
      picture: env.Image || undefined,
      sub: ''
    })

    await this.emailService.sendWelcomeEmail(newUser.email)
    const token = Auth.generateToken(newUser)
    return {
      result: { isCreate: true, user: this.usersRepository.toPublic(newUser) },
      token
    }
  }

  async loginWithPassword ({ email, password }) {
    const user = await this.usersRepository.findActiveByEmail(email)
    if (!user) {
      eh.throwError('Usuario no registrado', 404)
    }
    if (user.enable === false) {
      eh.throwError('Usuario bloqueado', 403)
    }

    const passwordMatch = await PasswordHandler.compare(password, user.password)
    if (!passwordMatch) {
      eh.throwError('Email o password no validos', 401)
    }

    const token = Auth.generateToken(user)
    return {
      result: { isCreate: false, user: this.usersRepository.toPublic(user) },
      token
    }
  }

  async getPaginatedUsers (page = 0, size = 20) {
    const excludedEmails = Auth.getSuperUserEmails()

    const { count, rows } = await this.usersRepository.findPaginatedExcludingEmails(
      excludedEmails,
      page,
      size
    )

    return {
      PaginationData: buildUsersPagination(count, page, size),
      users: rows
    }
  }

  async getUserById (id) {
    const user = await this.usersRepository.findPublicById(id)
    if (!user || user.deleteAt === true) {
      eh.throwError('User not found', 404)
    }
    return user
  }

  async updateUser (id, newData, requester = {}) {
    const isAdmin = [0, 2].includes(requester.userRole)

    if (!isAdmin && requester.userId && requester.userId !== id) {
      eh.throwError('Acción no permitida.', 403)
    }

    const user = await this.usersRepository.findById(id)
    if (!user) {
      eh.throwError('Usuario no encontrado', 404)
    }

    if (!newData.password) {
      const parsedData = {}
      if (newData.given_name !== undefined) parsedData.given_name = newData.given_name
      if (newData.picture !== undefined) parsedData.picture = newData.picture
      if (newData.nickname !== undefined) parsedData.nickname = newData.nickname
      if (newData.country !== undefined) parsedData.country = newData.country

      if (isAdmin) {
        if (newData.role !== undefined) {
          if (![0, 1, 2].includes(newData.role)) {
            eh.throwError('El campo role no es válido', 400)
          }
          parsedData.role = newData.role
        }
        if (newData.enable !== undefined) {
          parsedData.enable = newData.enable
        }
      }

      await user.update(parsedData)
    } else {
      const hashedPassword = await PasswordHandler.hash(newData.password)
      await user.update({ password: hashedPassword })
    }

    return this.usersRepository.toPublic(user)
  }

  async deleteUser (id) {
    const { status } = await this.usersRepository.softDelete(id)
    if (status === 'deleted') return { message: 'Usuario borrado exitosamente.' }
    if (status === 'already_deleted') return { message: 'El usuario ya está borrado.' }
    return { message: 'Usuario no encontrado.' }
  }
}

export default UsersService

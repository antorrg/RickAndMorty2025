import UuidHandler from '../utils/uuidHandler.js'
import env from '../../config/envConfig.js'
import eh from '../utils/errorHandler.js'

class MiddlewareHandler {
  static middError (message, status = 500) {
    return eh.middError(message, status)
  }

  static validateBoolean (value) {
    if (typeof value === 'boolean') return value
    if (value === 'true') return true
    if (value === 'false') return false
    throw new Error('Invalid boolean value')
  }

  static validateInt (value) {
    const intValue = Number(value)
    if (isNaN(intValue) || !Number.isInteger(intValue)) throw new Error('Invalid integer value')
    return intValue
  }

  static validateFloat (value) {
    const floatValue = parseFloat(value)
    if (isNaN(floatValue)) throw new Error('Invalid float value')
    return floatValue
  }

  static validateValue (value, fieldType, fieldName, itemIndex = null) {
    const indexInfo = itemIndex !== null ? ` in item[${itemIndex}]` : ''

    switch (fieldType) {
      case 'boolean':
        return MiddlewareHandler.validateBoolean(value)
      case 'int':
        return MiddlewareHandler.validateInt(value)
      case 'float':
        return MiddlewareHandler.validateFloat(value)
      case 'array':
        if (!Array.isArray(value)) {
          throw new Error(`Invalid array value for field ${fieldName}${indexInfo}`)
        }
        return value
      case 'string':
      default:
        if (typeof value !== 'string') {
          throw new Error(`Invalid string value for field ${fieldName}${indexInfo}`)
        }
        return value
    }
  }

  static validateFields (requiredFields = []) {
    return (req, res, next) => {
      const newData = req.body
      if (!newData || Object.keys(newData).length === 0) {
        return next(MiddlewareHandler.middError('Invalid parameters', 400))
      }
      const missingFields = requiredFields.filter(field => !(field.name in newData))
      if (missingFields.length > 0) {
        return next(MiddlewareHandler.middError(`Missing parameters: ${missingFields.map(f => f.name).join(', ')}`, 400))
      }
      try {
        requiredFields.forEach(field => {
          const value = newData[field.name]
          newData[field.name] = MiddlewareHandler.validateValue(value, field.type, field.name)
        })

        Object.keys(newData).forEach(key => {
          if (!requiredFields.some(field => field.name === key)) {
            delete newData[key]
          }
        })
      } catch (error) {
        return next(MiddlewareHandler.middError(error.message, 400))
      }
      req.body = newData
      return next()
    }
  }

  static validateFieldsWithItems (requiredFields = [], secondFields = [], arrayFieldName) {
    return (req, res, next) => {
      try {
        const firstData = { ...req.body }
        const secondData = Array.isArray(req.body[arrayFieldName])
          ? [...req.body[arrayFieldName]]
          : null

        if (!firstData || Object.keys(firstData).length === 0) {
          return next(MiddlewareHandler.middError('Invalid parameters', 400))
        }

        const missingFields = requiredFields.filter((field) => !(field.name in firstData))
        if (missingFields.length > 0) {
          return next(MiddlewareHandler.middError(`Missing parameters: ${missingFields.map(f => f.name).join(', ')}`, 400))
        }

        requiredFields.forEach(field => {
          const value = firstData[field.name]
          firstData[field.name] = MiddlewareHandler.validateValue(value, field.type, field.name)
        })

        Object.keys(firstData).forEach(key => {
          if (!requiredFields.some(field => field.name === key)) {
            delete firstData[key]
          }
        })

        if (!secondData || secondData.length === 0) {
          return next(MiddlewareHandler.middError(`Missing ${arrayFieldName} array or empty array`, 400))
        }

        const invalidStringItems = secondData.filter((item) => typeof item === 'string')
        if (invalidStringItems.length > 0) {
          return next(
            MiddlewareHandler.middError(
              `Invalid "${arrayFieldName}" content: expected objects but found strings (e.g., ${invalidStringItems[0]})`,
              400
            )
          )
        }

        const validatedSecondData = []
        for (let index = 0; index < secondData.length; index++) {
          const item = { ...secondData[index] }
          const missingItemFields = secondFields.filter((field) => !(field.name in item))
          if (missingItemFields.length > 0) {
            return next(MiddlewareHandler.middError(
              `Missing parameters in ${arrayFieldName}[${index}]: ${missingItemFields.map(f => f.name).join(', ')}`,
              400
            ))
          }

          secondFields.forEach(field => {
            const value = item[field.name]
            item[field.name] = MiddlewareHandler.validateValue(value, field.type, field.name, index)
          })

          validatedSecondData.push(
            secondFields.reduce((acc, field) => {
              acc[field.name] = item[field.name]
              return acc
            }, {})
          )
        }

        req.body = {
          ...firstData,
          [arrayFieldName]: validatedSecondData
        }

        return next()
      } catch (err) {
        return next(MiddlewareHandler.middError(err.message, 400))
      }
    }
  }

  static validateQuery (requiredFields = []) {
    return (req, res, next) => {
      const queryObject = req.query || {}

      try {
        requiredFields.forEach(field => {
          let value = queryObject[field.name]

          if (value === undefined) {
            if (field.required) {
              throw new Error(`El parámetro "${field.name}" es obligatorio.`)
            }

            switch (field.type) {
              case 'boolean':
                value = false
                break
              case 'int':
                value = 1
                break
              case 'float':
                value = 1.0
                break
              case 'string':
              default:
                value = ''
            }
          } else {
            value = MiddlewareHandler.validateValue(value, field.type, field.name)
          }

          queryObject[field.name] = value
        })

        Object.keys(queryObject).forEach(key => {
          if (!requiredFields.some(field => field.name === key)) {
            delete queryObject[key]
          }
        })
      } catch (error) {
        return next(MiddlewareHandler.middError(error.message, 400))
      }

      req.query = queryObject
      return next()
    }
  }

  static validateRegex (validRegex, nameOfField, message = null) {
    return (req, res, next) => {
      if (!validRegex || !nameOfField || nameOfField.trim() === '') {
        return next(MiddlewareHandler.middError('Missing parameters in function!', 400))
      }
      const field = req.body[nameOfField]
      const personalizedMessage = message ? ' ' + message : ''
      if (!field || typeof field !== 'string' || field.trim() === '') {
        return next(MiddlewareHandler.middError(`Missing ${nameOfField}`, 400))
      }
      if (!validRegex.test(field)) {
        return next(MiddlewareHandler.middError(`Invalid ${nameOfField} format!${personalizedMessage}`, 400))
      }
      return next()
    }
  }

  static middUuid (fieldName) {
    return (req, res, next) => {
      const id = req.params[fieldName]
      if (!id) return next(MiddlewareHandler.middError('Falta el id', 400))
      if (!UuidHandler.isValid(id)) return next(MiddlewareHandler.middError('Parametros no permitidos', 400))
      return next()
    }
  }

  static middIntId (fieldName) {
    return (req, res, next) => {
      const id = req.params[fieldName]
      if (!id) return next(MiddlewareHandler.middError('Falta el id', 400))
      if (!Number.isInteger(Number(id))) return next(MiddlewareHandler.middError('Parametros no permitidos', 400))
      return next()
    }
  }

  static logRequestBody (req, res, next) {
    if (env.Status !== 'test') {
      return next()
    }
    const timestamp = new Date().toISOString()
    console.log(`[${timestamp}] Request Body:`, req.body)
    return next()
  }
}

export default MiddlewareHandler

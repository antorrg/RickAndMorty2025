import { Op, QueryTypes } from 'sequelize'
import { Genre, Platform, sequelize } from '../../config/database.js'
import {
  mapVideogamePublicListItem,
  mapVideogameCartItem,
  mapVideogameOrderItem,
  mapVideogameDetail,
  mapVideogameAdminListItem
} from './videogames.mapper.js'

const buildOrderSql = (order) => {
  if (!order || order === 'none') return 'ORDER BY v."name" ASC'
  const [rawDir, fieldKey] = String(order).split('_')
  const direction = rawDir && rawDir.toUpperCase() === 'DESC' ? 'DESC' : 'ASC'
  if (fieldKey === 'N') return `ORDER BY v."name" ${direction}`
  if (fieldKey === 'P') return `ORDER BY v."price" ${direction}`
  return 'ORDER BY v."name" ASC'
}

class VideogamesRepository {
  constructor (baseRepository) {
    this.baseRepo = baseRepository
  }

  // --- Lecturas públicas tipo view (sequelize.query sin hidratación ORM) ---

  async findPublicPaginatedView ({ page = 0, size = 5, platforms, genres, minPrice, maxPrice, order, name }) {
    const parsedPage = +page
    const parsedSize = +size
    const conditions = ['v."enable" = true', 'v."deleteAt" = false']
    const replacements = {
      limit: parsedSize,
      offset: parsedPage * parsedSize
    }

    if (platforms) {
      const arrayPlatforms = platforms.split(',').map((p) => p.trim()).filter(Boolean)
      if (arrayPlatforms.length > 0) {
        replacements.platforms = arrayPlatforms
        conditions.push(`EXISTS (
          SELECT 1
          FROM "videogame_platform" vp
          INNER JOIN "Platforms" p ON p."id" = vp."PlatformId"
          WHERE vp."VideogameId" = v."id"
            AND p."deleteAt" = false
            AND p."name" IN (:platforms)
        )`)
      }
    }

    if (genres) {
      const arrayGenres = genres.split(',').map((g) => g.trim()).filter(Boolean)
      if (arrayGenres.length > 0) {
        replacements.genres = arrayGenres
        conditions.push(`EXISTS (
          SELECT 1
          FROM "videogame_genre" vg
          INNER JOIN "Genres" g ON g."id" = vg."GenreId"
          WHERE vg."VideogameId" = v."id"
            AND g."deleteAt" = false
            AND g."name" IN (:genres)
        )`)
      }
    }

    if (minPrice !== undefined && minPrice !== '' && maxPrice !== undefined && maxPrice !== '') {
      replacements.minPrice = +minPrice
      replacements.maxPrice = +maxPrice
      conditions.push('v."price" BETWEEN :minPrice AND :maxPrice')
    } else if (minPrice !== undefined && minPrice !== '') {
      replacements.minPrice = +minPrice
      conditions.push('v."price" >= :minPrice')
    } else if (maxPrice !== undefined && maxPrice !== '') {
      replacements.maxPrice = +maxPrice
      conditions.push('v."price" <= :maxPrice')
    }

    if (name) {
      replacements.name = `%${name}%`
      conditions.push('v."name" ILIKE :name')
    }

    const whereSql = `WHERE ${conditions.join(' AND ')}`
    const orderSql = buildOrderSql(order)

    const countSql = `
      SELECT COUNT(DISTINCT v."id")::int AS total
      FROM "Videogames" v
      ${whereSql}
    `

    const dataSql = `
      SELECT
        v."id",
        v."name",
        v."image",
        v."price",
        v."physicalGame",
        COALESCE(
          (
            SELECT ARRAY_AGG(DISTINCT p."name")
            FROM "videogame_platform" vp
            INNER JOIN "Platforms" p ON p."id" = vp."PlatformId"
            WHERE vp."VideogameId" = v."id" AND p."deleteAt" = false
          ),
          ARRAY[]::text[]
        ) AS "Platforms"
      FROM "Videogames" v
      ${whereSql}
      ${orderSql}
      LIMIT :limit OFFSET :offset
    `

    const [countRows, rows] = await Promise.all([
      sequelize.query(countSql, { replacements, type: QueryTypes.SELECT }),
      sequelize.query(dataSql, { replacements, type: QueryTypes.SELECT })
    ])

    const count = Number(countRows[0]?.total ?? 0)
    return {
      count,
      rows: rows.map(mapVideogamePublicListItem)
    }
  }

  async findPublicDetailView (id) {
    const sql = `
      SELECT
        v."id",
        v."name",
        v."description",
        v."image",
        v."released",
        v."price",
        COALESCE(
          (
            SELECT ARRAY_AGG(DISTINCT g."name")
            FROM "videogame_genre" vg
            INNER JOIN "Genres" g ON g."id" = vg."GenreId"
            WHERE vg."VideogameId" = v."id" AND g."deleteAt" = false
          ),
          ARRAY[]::text[]
        ) AS "Genres",
        COALESCE(
          (
            SELECT ARRAY_AGG(DISTINCT p."name")
            FROM "videogame_platform" vp
            INNER JOIN "Platforms" p ON p."id" = vp."PlatformId"
            WHERE vp."VideogameId" = v."id" AND p."deleteAt" = false
          ),
          ARRAY[]::text[]
        ) AS "Platforms"
      FROM "Videogames" v
      WHERE v."id" = :id AND v."deleteAt" = false
      LIMIT 1
    `

    const rows = await sequelize.query(sql, {
      replacements: { id },
      type: QueryTypes.SELECT
    })

    if (!rows || rows.length === 0) return null
    return mapVideogameDetail(rows[0])
  }

  async findPublicByIdsView (ids, { includeDetails = false } = {}) {
    if (!Array.isArray(ids) || ids.length === 0) {
      return []
    }

    if (!includeDetails) {
      const leanSql = `
        SELECT
          v."id",
          v."name",
          v."image",
          v."price",
          v."physicalGame"
        FROM "Videogames" v
        WHERE v."id" IN (:ids)
      `
      const rows = await sequelize.query(leanSql, {
        replacements: { ids },
        type: QueryTypes.SELECT
      })
      return rows.map(mapVideogameCartItem)
    }

    const detailedSql = `
      SELECT
        v."id",
        v."name",
        v."description",
        v."image",
        v."price",
        v."physicalGame",
        COALESCE(
          (
            SELECT ARRAY_AGG(DISTINCT g."name")
            FROM "videogame_genre" vg
            INNER JOIN "Genres" g ON g."id" = vg."GenreId"
            WHERE vg."VideogameId" = v."id" AND g."deleteAt" = false
          ),
          ARRAY[]::text[]
        ) AS "Genres",
        COALESCE(
          (
            SELECT ARRAY_AGG(DISTINCT p."name")
            FROM "videogame_platform" vp
            INNER JOIN "Platforms" p ON p."id" = vp."PlatformId"
            WHERE vp."VideogameId" = v."id" AND p."deleteAt" = false
          ),
          ARRAY[]::text[]
        ) AS "Platforms"
      FROM "Videogames" v
      WHERE v."id" IN (:ids)
    `

    const rows = await sequelize.query(detailedSql, {
      replacements: { ids },
      type: QueryTypes.SELECT
    })

    return rows.map(mapVideogameOrderItem)
  }

  // --- Operaciones ORM con BaseRepository (admin / mutaciones) ---

  async findAdminPaginated ({ page = 0, size = 5, platforms, genres, minPrice, maxPrice, order, name }) {
    const parsedPage = +page
    const parsedSize = +size
    const filters = { deleteAt: false }
    const platformsFilters = {}
    const genresFilters = {}
    const orderFilter = []

    if (order && order !== 'none') {
      const auxArray = order.split('_')
      switch (auxArray[1]) {
        case 'N':
          orderFilter.push(['name', auxArray[0]])
          break
        case 'P':
          orderFilter.push(['price', auxArray[0]])
          break
      }
    }

    if (platforms) {
      platformsFilters.name = { [Op.in]: platforms.split(',') }
    }

    if (genres) {
      genresFilters.name = { [Op.in]: genres.split(',') }
    }

    if (minPrice && maxPrice) {
      filters.price = { [Op.between]: [+minPrice, +maxPrice] }
    } else if (minPrice) {
      filters.price = { [Op.gte]: +minPrice }
    } else if (maxPrice) {
      filters.price = { [Op.lte]: +maxPrice }
    }

    if (name) {
      filters.name = { [Op.iLike]: `%${name}%` }
    }

    const allNamesRows = await this.baseRepo.findAll({
      attributes: ['name'],
      where: { deleteAt: false }
    })
    const nombres = allNamesRows?.map((vg) => vg.get({ plain: true }).name) ?? []

    const { count, rows } = await this.baseRepo.findAndCountAll({
      where: filters,
      order: orderFilter,
      include: [
        {
          model: Genre,
          attributes: ['name'],
          where: { ...genresFilters, deleteAt: false },
          through: { attributes: [] }
        },
        {
          model: Platform,
          attributes: ['name'],
          where: { ...platformsFilters, deleteAt: false },
          through: { attributes: [] }
        }
      ],
      limit: parsedSize,
      offset: parsedPage * parsedSize,
      distinct: true
    })

    return {
      count,
      nombres,
      rows: rows.map(mapVideogameAdminListItem)
    }
  }

  async findById (id) {
    return this.baseRepo.findByPk(id)
  }

  async findOrCreateByName (name, defaults) {
    return this.baseRepo.findOrCreate({ name, deleteAt: false }, defaults)
  }

  async softDelete (id) {
    return this.baseRepo.softDelete(id)
  }
}

export default VideogamesRepository

const dataBulk = async (table, data) => {
  try {
    const existingDatas = await table.findAll()
    if (existingDatas.length === 0) {
      await table.bulkCreate(data)
      console.log(`"${table.getTableName()}" table filled successfully`)
    } else {
      console.log(`The "${table.getTableName()}" table already contains data.`)
    }
  } catch (error) {
    console.error({ error: error.message })
  }
}

export default dataBulk

import {sqliteTable,text,integer,index} from 'drizzle-orm/sqlite-core'
export const accounts=sqliteTable('accounts',{
 id:text().primaryKey(),login:text().notNull().unique(),host:text().notNull(),role:text().notNull(),company:text().notNull(),salt:text().notNull(),secret:text().notNull(),seen:integer().notNull().default(0)
})
export const sessions=sqliteTable('sessions',{token:text().primaryKey(),account:text().notNull(),expires:integer().notNull()})
export const attempts=sqliteTable('attempts',{key:text().primaryKey(),n:integer().notNull(),until:integer().notNull()})
export const stock=sqliteTable('stock',{id:text().primaryKey(),owner:text().notNull(),data:text().notNull(),total:integer().notNull(),revision:integer().notNull()})
export const orders=sqliteTable('orders',{
 key:text().primaryKey(),buyer:text().notNull(),seller:text(),part:text(),state:integer().notNull(),qty:integer().notNull(),data:text().notNull(),updated:integer().notNull(),actor:text().notNull()
},t=>[index('by_part').on(t.part,t.state),index('by_buyer').on(t.buyer),index('by_seller').on(t.seller)])
export const bookmarks=sqliteTable('bookmarks',{key:text().primaryKey(),account:text().notNull(),part:text().notNull()})

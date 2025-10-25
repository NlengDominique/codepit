import figlet from "figlet"
import index from "./index.html";
import {Database} from "bun:sqlite"
import type { Post } from "./types";

const db = new Database('posts.db')
db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`)

const server = Bun.serve({
    port:3000,
    routes:{
        '/api/posts':{
            GET: () => {
                const posts = db.query('SELECT * FROM posts').all()
                return Response.json(posts)
            },
            POST: async req => {
              const post : Omit<Post, 'id' | 'created_at'> = await req.json()
              const id = crypto.randomUUID()
              db.query(
					`INSERT INTO posts (id, title, content, created_at)
           VALUES (?, ?, ?, ?)`,
				).run(id, post.title, post.content, new Date().toISOString());

				return Response.json({id, ...post}, {status: 201});
            }
        },
      '/api/posts/:id': {
           GET: req => {
                const post = db.query('SELECT * FROM posts WHERE id = ?').get(req.params.id)
                if(!post){
                  return new Response('Not found',{status:404})
                }
                return Response.json(post)
              },
            DELETE: req => {
                const id = req.params.id
                const post = db.query('SELECT * FROM posts WHERE id = ?').get(id)
                if(!post){
                  return new Response('Not found',{status:404})
                }

                db.query('DELETE FROM posts WHERE id = ?').run(id)
               return Response.json({ message: 'Post deleted successfully' }) 
                
              },
          }

    },

    error(error){
      console.error(error.message)
      return new Response('Internal Server Error', {status: 500})
    }
})

console.log(`Listening on ${server.url}`)

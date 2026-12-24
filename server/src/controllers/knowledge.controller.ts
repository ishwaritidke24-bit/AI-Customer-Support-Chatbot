import type { Request, Response } from 'express'
import * as knowledgeService from '../services/knowledge.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const create = asyncHandler(async (req: Request, res: Response) => {
  const article = await knowledgeService.createArticle(req.user!, req.body)
  res.status(201).json({
    success: true,
    data: { article },
  })
})

export const list = asyncHandler(async (req: Request, res: Response) => {
  const isStaff = req.user?.role === 'agent' || req.user?.role === 'admin'
  const filters = isStaff ? req.query : { ...req.query, published: true }
  const articles = await knowledgeService.listArticles(filters)
  res.status(200).json({
    success: true,
    data: { articles },
  })
})

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const isStaff = req.user?.role === 'agent' || req.user?.role === 'admin'
  const article = await knowledgeService.getArticleById(String(req.params.id), isStaff)
  res.status(200).json({
    success: true,
    data: { article },
  })
})

export const update = asyncHandler(async (req: Request, res: Response) => {
  const article = await knowledgeService.updateArticle(String(req.params.id), req.body)
  res.status(200).json({
    success: true,
    data: { article },
  })
})

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await knowledgeService.deleteArticle(String(req.params.id))
  res.status(200).json({
    success: true,
    message: 'Knowledge article deleted',
  })
})

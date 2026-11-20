import type { Request, Response } from 'express';
import { getStringParam, sendData } from '../../lib/http';
import * as favoriteService from './favorite.service';
import type { FavoriteCreateInput } from './favorite.schemas';

export async function list(req: Request, res: Response): Promise<void> {
  sendData(res, await favoriteService.getFavorites(req.auth!.userId));
}

export async function create(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await favoriteService.addFavorite(req.auth!.userId, req.body as FavoriteCreateInput),
    201,
  );
}

export async function remove(req: Request, res: Response): Promise<void> {
  sendData(
    res,
    await favoriteService.removeFavorite(req.auth!.userId, getStringParam(req, 'favoriteId')),
  );
}

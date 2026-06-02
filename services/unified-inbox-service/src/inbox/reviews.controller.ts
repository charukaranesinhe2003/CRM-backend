import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  findAll() {
    return this.reviewsService.findAll();
  }

  @Post(':id/reply')
  reply(@Param('id') id: string, @Body() body: { replyText: string }) {
    return this.reviewsService.replyToReview(id, body.replyText);
  }
}

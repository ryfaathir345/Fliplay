FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev libonig-dev libpq-dev \
    && docker-php-ext-install pdo_mysql pdo_pgsql mbstring zip \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite \
    && printf 'Listen ${PORT}\n' > /etc/apache2/ports.conf \
    && printf '%s\n' '<VirtualHost *:${PORT}>' '    DocumentRoot /app/public' \
        '    <Directory /app/public>' '        AllowOverride All' '        Require all granted' \
        '    </Directory>' '</VirtualHost>' > /etc/apache2/sites-available/000-default.conf \
    && printf 'upload_max_filesize=10M\npost_max_size=12M\n' > /usr/local/etc/php/conf.d/uploads.ini

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY . .
RUN mkdir -p bootstrap/cache storage/app/private storage/app/public storage/framework/cache/data \
        storage/framework/views storage/framework/sessions storage/logs \
    && composer install --no-dev --no-interaction --optimize-autoloader \
    && chown -R www-data:www-data storage bootstrap/cache

ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-ec", "mkdir -p storage/app/public/media && chown www-data:www-data storage/app/public storage/app/public/media && php artisan storage:link --force && php artisan migrate --force && ([ \"${SEED_ON_BOOT:-false}\" != \"true\" ] || php artisan db:seed --force) && exec apache2-foreground"]

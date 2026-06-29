package com.knowledgeos;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.redis.RedisRepositoriesAutoConfiguration;
import org.springframework.retry.annotation.EnableRetry;

// Exclude RedisRepositoriesAutoConfiguration to avoid conflict with JPA repositories
@SpringBootApplication(exclude = {RedisRepositoriesAutoConfiguration.class})
@EnableRetry
public class KnowledgeOsApplication {

    public static void main(String[] args) {
        SpringApplication.run(KnowledgeOsApplication.class, args);
    }
}

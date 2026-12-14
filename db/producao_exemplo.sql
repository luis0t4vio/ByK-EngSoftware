UPDATE produtos SET producao_diaria = CASE slug
    WHEN 'bolo-de-cenoura-com-chocolate' THEN 2
    WHEN 'brigadeiro-gourmet' THEN 50
    WHEN 'beijinho-de-coco' THEN 40
    WHEN 'torta-de-limao' THEN 1
    WHEN 'cookie-de-chocolate' THEN 12
    ELSE 0 END;

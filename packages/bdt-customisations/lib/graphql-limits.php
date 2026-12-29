<?php

const BDT_GRAPHQL_MAX_NODES = 1000;
const BDT_GRAPHQL_DEFAULT_PAGE_SIZE = 10;

add_filter('graphql_is_batch_queries_enabled', '__return_false');

function bdt_nodes_inside_field($nodes_inside)
{
    return $nodes_inside;
}

function bdt_nodes_in_single_connection($nodes_inside)
{
    return 1 + $nodes_inside;
}

function bdt_nodes_in_connection($nodes_inside, $args)
{
    $page_size = ($args['first'] ?? 0) ?: ($args['last'] ?? 0) ?: BDT_GRAPHQL_DEFAULT_PAGE_SIZE;

    return $page_size * (1 + $nodes_inside);
}

add_filter('graphql_field_definition', function ($field) {
    if (!$field instanceof \GraphQL\Type\Definition\FieldDefinition) {
        return $field;
    }

    if (empty($field->config['isConnectionField'])) {
        $field->complexityFn = 'bdt_nodes_inside_field';
    } elseif (!empty($field->config['oneToOne'])) {
        $field->complexityFn = 'bdt_nodes_in_single_connection';
    } else {
        $field->complexityFn = 'bdt_nodes_in_connection';
    }

    return $field;
});

add_filter('graphql_validation_rules', function ($rules) {
    \GraphQL\Type\Introspection::typeNameMetaFieldDef()->complexityFn = 'bdt_nodes_inside_field';
    $rules['node_limit'] = new \GraphQL\Validator\Rules\QueryComplexity(BDT_GRAPHQL_MAX_NODES);

    return $rules;
});

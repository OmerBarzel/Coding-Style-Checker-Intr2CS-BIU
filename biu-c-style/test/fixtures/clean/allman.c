/*********************************
 * Name: Dan Cohen
 * ID: 123456789
 * Assignment: ex3
 *********************************/
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>

#define SIZE 10
#define MAX_NAME 20

enum Day
{
    SUNDAY,
    MONDAY
};

struct FeatureNode
{
    char *feature;
    struct FeatureNode *next;
};

typedef struct
{
    int playerHealth;
    bool isAlive;
} Player;

/* Sums the first arraySize cells of the array */
int sumArray(int array[], int arraySize);
/* Tells whether the number is even */
bool isEven(int number);
/* Counts the nodes of a list */
int countNodes(struct FeatureNode *head);
/* Prints a matrix */
void printMatrix(int matrix[][MAX_NAME], int rows, int cols);

int main(void)
{
    int numbers[SIZE];
    int matrix[SIZE][MAX_NAME];
    const int toBase = 12;
    enum Day lastDay = MONDAY;
    int *dynamic = NULL;
    for (int i = 0; i < SIZE; i++)
    {
        numbers[i] = i * toBase;
    }
    dynamic = malloc(SIZE * sizeof(int));
    if (dynamic == NULL)
    {
        return 1;
    }
    switch (lastDay)
    {
        case SUNDAY:
            printf("sunday\n");
            break;
        case MONDAY:
            printf("monday\n");
            break;
        default:
            break;
    }
    printf("%d %d\n", sumArray(numbers, SIZE), isEven(2));
    printMatrix(matrix, SIZE, MAX_NAME);
    free(dynamic);
    return 0;
}

/* Sums the first arraySize cells of the array */
int sumArray(int array[], int arraySize)
{
    int total = 0;
    for (int i = 0; i < arraySize; i++)
    {
        total += array[i];
    }
    return total;
}

/* Tells whether the number is even */
bool isEven(int number)
{
    return number % 2 == 0;
}

/* Counts the nodes of a list */
int countNodes(struct FeatureNode *head)
{
    int count = 0;
    while (head != NULL)
    {
        count++;
        head = head->next;
    }
    return count;
}

/* Prints a matrix; the second dimension size comes from the define */
void printMatrix(int matrix[][MAX_NAME], int rows, int cols)
{
    for (int i = 0; i < rows; i++)
    {
        for (int j = 0; j < cols; j++)
        {
            printf("%d ", matrix[i][j]);
        }
        printf("\n");
    }
}
